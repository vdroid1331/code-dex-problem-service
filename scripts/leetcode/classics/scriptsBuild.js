// Adds the problems that only exist in JavaScript and TypeScript to data/leetcode.json. Every solution runs in the real
// Node.js of the evaluator, which has to be built next to this repo: npm run build in code-dex-evaluator-service.
// Usage: node scriptsBuild.js <folder with the downloads> <file> [slugs]
const fs = require('fs');
const path = require('path');

const { toMarkdown } = require('../convert');
const { withoutTypes } = require('../verify');
const paid = require('./paid');
const { Random } = require('./random');
const { toStubs } = require('./scriptDriver');
const specs = require('./scriptSpecs');
const { openSources, solutionFiles } = require('./sources');

const EVALUATOR = path.join(__dirname, '../../../../code-dex-evaluator-service/dist/containers');
const EXECUTORS = { JAVASCRIPT: 'javaScriptExecutor', TYPESCRIPT: 'typeScriptExecutor' };
const AT_ONCE = 4;

async function run(language, code, inputs) {
    const Executor = require(path.join(EVALUATOR, EXECUTORS[language])).default;
    const { results, compileErrors } = await new Executor().collectEach({ code, limits: { timeMs: 10000 }, checker: { type: 'exact' } }, inputs);
    return results ?? inputs.map(() => ({ error: compileErrors }));
}

/** Published files are modules, but what users write is a script. */
const asScript = code => code.replace(/^export \{\};?$/m, '').replace(/^export (default )?/gm, '');

/** [{ name, language, code }], where each one in TypeScript is also one in JavaScript. */
function solutionsOf({ slug }, source) {
    const own = path.join(__dirname, 'solutions', `${slug}.ts`);
    const files = [...solutionFiles(source, 'ts'), ...(fs.existsSync(own) ? [{ name: 'own', code: fs.readFileSync(own, 'utf8') }] : [])];
    return files.map(({ name, code }) => ({ name, code: asScript(code) }))
        .flatMap(({ name, code }) => [{ name, language: 'TYPESCRIPT', code }, ...withoutTypes(code).map(plain => ({ name, language: 'JAVASCRIPT', code: plain }))]);
}

function describe({ slug, names, hasTime, isText }, html, samples) {
    const text = paid.statements.get(slug);
    const list = names.map(name => `\`${name}\``).join(', ');
    const note = `**Input and output on CodeDex:** The input has one line for each of these: ${list}.`
        + (isText ? '' : ' If you return objects, the output has their keys in the order of the alphabet.')
        + (hasTime ? ' Time is simulated: nothing waits, and every timer ends exactly on time.' : '');
    if(!text) return `${toMarkdown(html.replace(/<!--[^]*?-->/g, ''))}\n\n${note}`;
    const examples = samples.map(({ input, output }, i) => `**Example ${i + 1}:**\n\n\`\`\`\n${input.split('\n').map((line, at) => `${names[at]} = ${line}`).join('\n')}\n\`\`\`\n\n**Output:** \`${output}\``);
    return [text.text, ...examples, ...(text.rules.length > 0 ? [`**Constraints:**\n\n${text.rules.map(rule => `- ${rule}`).join('\n')}`] : []), note].join('\n\n');
}

/** Says why it can't be used, or nothing. */
async function check(problem, solutions) {
    const { codeStubs, tests } = problem;
    const inputs = tests.map(({ input }) => input);
    const end = language => codeStubs.find(stub => stub.language === language).endSnippet;
    const ran = await Promise.all(solutions.map(async solution => ({ ...solution, results: await run(solution.language, solution.code + end(solution.language), inputs) })));
    problem.remarks = [];
    const good = ran.filter(({ name, language, results }) => {
        const wrong = results.findIndex(({ output }, i) => output === undefined || tests[i].wanted !== undefined && output.trim() !== tests[i].wanted);
        if(wrong !== -1) problem.remarks.push(`${name} ${language}, test ${wrong}: ${inputs[wrong].slice(0, 150)} gives ${results[wrong].output?.trim().slice(0, 150) ?? results[wrong].error?.slice(0, 300)}, not ${tests[wrong].wanted?.slice(0, 150)}`);
        return wrong === -1;
    });
    if(new Set(good.map(({ name }) => name)).size < 2) return 'less than two solutions are right';
    if(new Set(good.map(({ language }) => language)).size < 2) return 'a language has no solution';
    for(const [i, test] of tests.entries()) {
        const outputs = new Set(good.map(({ results }) => results[i].output.trim()));
        if(outputs.size > 1) return `solutions disagree about ${inputs[i].slice(0, 300)}: ${[...outputs].map(output => output.slice(0, 200)).join(' or ')}`;
        [test.output] = outputs;
    }
    // What users start with has to compile, and be wrong
    for(const { language, userSnippet, endSnippet } of codeStubs) {
        const results = await run(language, userSnippet + endSnippet, inputs);
        if(results.some(({ error }) => /SyntaxError/.test(error))) return `the start code of ${language} doesn't compile: ${results[0].error}`;
        if(results.every(({ output }, i) => output?.trim() === tests[i].output)) return `the start code of ${language} is accepted`;
    }
    problem.agreed = good.map(({ name, language }) => `${language} ${name}`);
}

async function build(spec, source) {
    const text = fs.readFileSync(path.join(source.doocs, 'README_EN.md'), 'utf8');
    const html = text.slice(text.indexOf('<!-- description:start -->') + 26, text.indexOf('<!-- description:end -->'));
    if(source.isPaid && !paid.statements.has(spec.slug)) return { reason: 'has no statement of ours' };
    const seen = new Set();
    const toTest = (args, wanted, isSample) => {
        if(args.length !== spec.names.length) throw new Error(`a test has ${args.length} lines, not ${spec.names.length}`);
        return { input: args.map(String).join('\n'), wanted, isSample };
    };
    const tests = [...spec.samples.map(([args, wanted]) => toTest(args, wanted, true)), ...spec.tests(new Random(spec.slug)).map(args => toTest(args, undefined, false))]
        .filter(({ input }) => !seen.has(input) && seen.add(input));
    const problem = { spec, codeStubs: toStubs(spec), tests };
    const reason = await check(problem, solutionsOf(spec, source));
    return {
        reason, ...problem,
        kept: reason ? undefined : {
            slug: spec.slug, number: source.number, title: source.title, difficulty: text.match(/^difficulty: (\w+)/m)[1].toLowerCase(), tags: ['JavaScript'],
            description: describe(spec, html, tests.filter(({ isSample }) => isSample)), codeStubs: problem.codeStubs,
            testCases: tests.map(({ input, output, isSample }) => ({ input, output, isSample }))
        }
    };
}

async function main([folder, outputFile, ...slugs]) {
    const sources = openSources(folder);
    const queue = specs.filter(({ slug }) => slugs.length === 0 || slugs.includes(slug));
    const kept = [];
    let refused = 0;
    await Promise.all(Array.from({ length: AT_ONCE }, async () => {
        for(let spec = queue.shift(); spec; spec = queue.shift()) {
            const { slug } = spec;
            const { reason, remarks = [], ...problem } = await build(spec, sources.get(slug)).catch(error => ({ reason: error.stack.slice(0, 400) }));
            if(reason) refused++;
            else kept.push(problem.kept);
            console.log([reason ? `- ${slug}: ${reason}` : `${slug}: ${problem.tests.length} tests. ${problem.agreed.join(', ')}`, ...remarks.map(remark => `    ${remark}`)].join('\n'));
        }
    }));
    const added = new Set(kept.map(({ slug }) => slug));
    const others = fs.existsSync(outputFile) ? JSON.parse(fs.readFileSync(outputFile, 'utf8')).filter(({ slug }) => !added.has(slug)) : [];
    fs.writeFileSync(outputFile, JSON.stringify([...others, ...kept].sort((a, b) => a.number - b.number), null, 1));
    console.log(`${kept.length} problems for JavaScript, ${refused} refused`);
    process.exit();
}

if(require.main === module) main(process.argv.slice(2));
module.exports = { asScript };
