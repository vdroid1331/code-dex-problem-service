// Converts LeetCode datasets to CodeDex problems. README.md has the steps.
// Usage: node convert.js <downloads folder> <output file>
const fs = require('fs');
const path = require('path');
const TurndownService = require('turndown');

const { meetsConstraints } = require('./constraints');
const { parseSignature } = require('../../src/drivers/signature');
const checkers = require('./checkers');
const languages = require('./languages');
const { keepsPromises } = require('./promises');
const { parseLiteral, parseArguments, hasType, toStdin, toStdout } = require('./literals');

// verify.js drops some of them and keeps 25
const MAX_CANDIDATES = 40;
const MIN_HIDDEN_TESTS = 3;

// The checker compares text, so problems with several right answers can't be judged
const MANY_ANSWERS = /any of them|any valid|any one of|any such|any solution|any answer|any correct|any possible|return any\b|custom judge/i;
const ANY_ORDER = /\b(return|output)\b[^.]*\bany order\b/i;

const turndown = new TurndownService();
turndown.addRule('superscript', { filter: 'sup', replacement: text => `^${text}` });
turndown.addRule('subscript', { filter: 'sub', replacement: text => `\\_${text}` });

const readLines = (folder, files) => files.flatMap(file =>
    fs.readFileSync(path.join(folder, file), 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line)));

const decode = html => html.replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

const withPowers = html => html.replace(/<sup>\s*(.*?)\s*<\/sup>/g, '^$1');

function toMarkdown(html) {
    return turndown.turndown(html
        // Turndown ignores tags inside code, so write powers as text there
        .replace(/<code>[\s\S]*?<\/code>/g, code => withPowers(code).replace(/<sub>(.*?)<\/sub>/g, '_$1'))
        .replace(/<pre>([\s\S]*?)<\/pre>/g, (_, text) => `<p>${text.trim().replace(/\n/g, '<br>')}</p>`)
        .replace(/<p>&nbsp;<\/p>/g, ''));
}

function parseOutput(text, type) {
    if(type === 'string' && !/^".*"$/.test(text)) return text;
    const value = parseLiteral(text);
    return value === null && ['ListNode', 'TreeNode'].includes(type) ? [] : value;
}

function toTestCase({ input, output }, signature, isAllowed, sortOutput) {
    try {
        const args = parseArguments(input);
        const { params, returns } = signature;
        if(args.length !== params.length) return null;
        if(!args.every(([name, value], i) => name === params[i].name && hasType(value, params[i].type))) return null;
        if(!isAllowed(Object.fromEntries(args))) return null;
        const answer = parseOutput(output.trim(), returns);
        if(!hasType(answer, returns)) return null;
        if(sortOutput) answer.sort((a, b) => a < b ? -1 : a > b ? 1 : 0);
        const inputs = args.map(([, value], i) => toStdin(value, params[i].type));
        // echoes: what verify.js checks the drivers with
        const echoes = [...args.map(([, value], i) => [params[i].type, inputs[i], toStdout(value)]), [returns, toStdin(answer, returns), toStdout(answer)]];
        return { input: inputs.join('\n'), output: toStdout(answer), echoes };
    } catch {
        return null; // not a value, such as "Error: ..."
    }
}

function examples(html) {
    const text = decode(html);
    return [...text.matchAll(/Input:?\s*([\s\S]*?)\s*Output:?\s*([^\n]*)/g)].map(([, input, output]) => ({ input, output }));
}

/** Half are the longest inputs, the rest are spread over all sizes. */
function pickTests(tests, most) {
    if(tests.length <= most) return tests;
    const bySize = tests.toSorted((a, b) => b.input.length - a.input.length);
    const longest = bySize.splice(0, Math.floor(most / 2));
    const count = most - longest.length;
    const spread = Array.from({ length: count }, (_, i) => bySize[Math.floor(i * bySize.length / count)]);
    return [...spread.reverse(), ...longest.reverse()];
}

function convert(details, tests) {
    const statement = decode(withPowers(details.content));
    const stub = lang => details.code_snippets.find(snippet => snippet.lang === lang)?.code ?? '';
    const signature = parseSignature(stub('cpp'), stub('java'));

    if(JSON.stringify(signature.returns).includes('double')) throw new Error('Returns decimals');
    if(MANY_ANSWERS.test(statement)) throw new Error('Several right answers');
    const sortOutput = Array.isArray(signature.returns) && /any order/i.test(statement);
    if(sortOutput && !(ANY_ORDER.test(statement) && ['int', 'long', 'string'].includes(signature.returns[0]))) throw new Error('Several right answers');

    const constraints = [...details.content.split('Constraints:').at(-1).matchAll(/<li>([\s\S]*?)<\/li>/g)].map(([, html]) => decode(withPowers(html)).trim());
    const types = Object.fromEntries(signature.params.map(({ name, type }) => [name, type]));
    const allows = (rules, args) => meetsConstraints(rules, args, types, statement);

    // The examples are right, so a rule that they break was misunderstood
    const sampleArgs = [];
    const samples = examples(details.content).map(test => toTestCase(test, signature, args => sampleArgs.push(args), sortOutput));
    if(samples.length === 0 || samples.includes(null)) throw new Error('Unreadable examples');
    const rules = constraints.filter(rule => sampleArgs.every(args => allows([rule], args)));
    const toCase = test => toTestCase(test, signature, args => allows(rules, args) && keepsPromises(details.title_slug, args), sortOutput);

    const seen = new Set(samples.map(test => test.input));
    const hidden = tests.map(toCase).filter(test => test && !seen.has(test.input) && seen.add(test.input));
    if(hidden.length < MIN_HIDDEN_TESTS) throw new Error('Too few valid tests');

    return {
        slug: details.title_slug,
        number: Number(details.frontend_id),
        title: details.title,
        difficulty: details.difficulty.toLowerCase(),
        tags: details.topic_tags,
        description: toMarkdown(details.content),
        testCases: [...samples.map(test => ({ ...test, isSample: true })), ...pickTests(hidden, MAX_CANDIDATES).map(test => ({ ...test, isSample: false }))],
        ...(checkers[details.title_slug] && { checker: checkers[details.title_slug] }),
        signature: { ...signature, sortAnswer: sortOutput },
        codeStubs: Object.entries(languages).map(([language, { datasetKey, addPlaceholder, driver, stub: makeStub }]) => ({
            language,
            ...driver(signature, sortOutput),
            userSnippet: datasetKey ? addPlaceholder(stub(datasetKey).replace(/\r/g, '').trimEnd()) : makeStub(signature)
        }))
    };
}

function main([folder, outputFile]) {
    const details = new Map(readLines(folder, ['ww-train.jsonl', 'ww-test.jsonl', 'ww-validation.jsonl']).map(item => [item.title_slug, item]));
    const problems = [];
    const skipped = {};
    for(const { task_id: slug, input_output: tests } of readLines(folder, ['train.jsonl', 'test.jsonl'])) {
        try {
            const item = details.get(slug);
            if(!item?.content || item.is_paid_only) throw new Error('Premium or missing');
            problems.push(convert(item, tests));
        } catch(error) {
            const reason = error.message.replace(/^(Unsupported type).*/, '$1');
            (skipped[reason] ??= []).push(slug);
        }
    }
    problems.sort((a, b) => a.number - b.number);
    fs.writeFileSync(outputFile, JSON.stringify(problems));
    console.log(`Converted ${problems.length} problems`);
    for(const [reason, slugs] of Object.entries(skipped)) console.log(`Skipped ${slugs.length}: ${reason} (${slugs.slice(0, 4).join(', ')})`);
}

if(require.main === module) main(process.argv.slice(2));

module.exports = { decode, examplesOf: examples, pickTests, toMarkdown, withPowers };
