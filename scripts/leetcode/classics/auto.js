// Describes problems like specs.js does, but from the dataset alone: the signature is that of the stubs, and
// rules.js makes the tests. Those that need more than their constraints say are refused, with the reason.
const { parseSignature, toTypeName } = require('../../../src/drivers/signature');
const { decode, withPowers } = require('../convert');
const { hasType } = require('../literals');
const { keepsPromises } = require('../promises');
const checkers = require('./checkers');
const hints = require('./hints');
const manyAnswers = require('./manyAnswers');
const { parseMethod } = require('./adapters');
const { keepsRules, makeInput, readRules } = require('./rules');

/** For problems with several right answers. The others of these are refused. */
const CHECKERS = { 'rearrange-string-k-distance-apart': checkers.apart, 'find-the-last-marked-nodes-in-tree': checkers.lastMarked, ...manyAnswers };
const MANY_ANSWERS = /any of them|any valid|any one of|any such|any solution|any answer|any correct|any possible|return any\b|custom judge/i;
const SIZES = [1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 8, 8, 10, 10, 12, 15, 20, 25, 30, 40, 60, 100, 200, 400, 800, 1500, 2000];
const SPREADS = ['narrow', 'middle', 'narrow', 'wide'];
const MAX_SIZE = 60000; // characters of a test
const LONGEST_ROWS = 40; // of tables
const MIN_TESTS = 12;

/** Sentences about the input that no constraint repeats, such as "It is guaranteed that a path exists". */
function findPromise(statement, rules) {
    const about = { 'sorted': ['sorted', 'rising'], 'permutation': ['permutation'], '(?:distinct|unique) (?!indices|positions|ways|number)': ['distinct', 'permutation', 'rising'], '(?:undirected|rooted|valid|directed|n-ary) tree|tree with': ['tree'], 'binary search tree|bst': ['searchTree'], 'acyclic|connected|bipartite|palindrom\\w+|valid|well-formed|encoded|circular linked': [] };
    const sentences = statement.split(/Example 1|Constraints:/)[0].split(/(?<=[.!?])\s+|\n+/);
    return sentences.find(sentence => {
        if(/guarantee|you (?:may|can) assume|it is given that|test ?cases? (?:are|is) generated|input is generated/i.test(sentence) && !/(?:32|64)-bit|fits? in/i.test(sentence)) return true;
        if(!/^\W*(?:you are (?:also )?given|given|there (?:is|are|exists?)|the (?:array|graph|tree|string|matrix|integers?)) /i.test(sentence) || / (?:called|considered|said to|defined|if) /.test(sentence)) return false;
        return Object.entries(about).some(([pattern, kinds]) => new RegExp(`\\b(?:${pattern})\\b`, 'i').test(sentence) && !rules.words.some(({ kind }) => kinds.includes(kind)));
    });
}

function describe(slug, details, statement, hint) {
    const text = decode(withPowers(statement.html));
    if(hint.method) return { slug, method: hint.method, text, params: parseMethod(hint.method).params, checker: hint.checker ?? CHECKERS[slug] };
    if(!details) throw new Error('not in the dataset');
    const stub = lang => details.code_snippets.find(snippet => snippet.lang === lang)?.code ?? '';
    const [cpp, java] = [stub('cpp'), stub('java')];
    if(!/class Solution/.test(cpp)) throw new Error('design');
    const signature = parseSignature(cpp, java);
    if(MANY_ANSWERS.test(text) && !CHECKERS[slug] && !hint.checker && !hint.oneAnswer) throw new Error('several right answers');

    const { name, params, returns } = signature;
    const [, javaReturns, javaParams] = java.match(/public (?:static )?(\S.*?) \w+\((.*)\)/);
    const lists = javaParams.split(/,\s*(?![^<]*>)/).map(param => param.startsWith('List<'));
    const method = `${name}(${params.map(({ name, type }, i) => `${toTypeName(type)}${lists[i] ? '~' : ''} ${name}`).join(', ')}) ${toTypeName(returns)}${javaReturns.startsWith('List<') ? '~' : ''}`;
    parseMethod(method);

    const isAnyOrder = /any order/i.test(text);
    const checker = hint.checker ?? CHECKERS[slug];
    if(checker || hint.oneAnswer) return { slug, method, text, params, checker: checker ?? (/double/.test(JSON.stringify(returns)) ? checkers.float : undefined) };
    if(isAnyOrder && !Array.isArray(returns)) throw new Error('several right answers');
    const isDecimal = JSON.stringify(returns).includes('double');
    if(isDecimal && isAnyOrder) throw new Error('several right answers');
    return { slug, method, text, params, checker: isDecimal ? checkers.float : isAnyOrder ? checkers.unordered : undefined };
}

/**
 * samples: the arguments of the examples, as { name: value }. known: arguments of tests from the dataset.
 * Returns the spec with inputs, or throws the reason against it.
 */
function autoSpec(slug, details, statement, samples, known) {
    const hint = hints[slug] ?? {};
    const { text, params, ...spec } = describe(slug, details, statement, hint);
    Object.assign(spec, { broken: hint.broken, enough: hint.enough, fewAnswers: hint.fewAnswers, onlyAnswer: hint.onlyAnswer });
    if(hint.make) return { ...spec, tests: r => SIZES.concat(SIZES).map(size => hint.make(r, Math.min(size, hint.most ?? Infinity))).filter(args => args && JSON.stringify(args).length < MAX_SIZE) };
    const lines = [...statement.html.split('Constraints:').at(-1).matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map(([, html]) => decode(withPowers(html)).trim()).filter(line => !hint.skip?.test(line)).concat(hint.add ?? []);
    if(lines.length === 0) throw new Error('no constraints');
    let rules;
    let refusal;
    try {
        // "edges[i] = [ui, vi]" is often only in the statement
        const described = [...text.split('Constraints:')[0].matchAll(/\b([A-Za-z_]\w*\[i\] = \[[a-zA-Z_][\w, ]*\])/g)].map(([, line]) => line);
        rules = readRules([...described, ...lines], params);
        if(rules.words.some(({ kind, name }) => kind === 'tree' && !Array.isArray(params.find(param => param.name === name).type[0]))) throw new Error('a tree of parents');
        const promise = !hint.promised && findPromise(text, rules);
        if(promise) throw new Error(`promises: ${promise.trim().slice(0, 150)}`);
        if(!samples.every(args => keepsRules(rules, args, params))) throw new Error('an example breaks a rule');
    } catch(error) {
        refusal = error;
    }
    // Those of the dataset were made for the problem, so what we can't read is no reason against them
    const isValue = ({ name, type }, args) => hasType(type === 'TreeNode' && Array.isArray(args[name]) ? args[name].slice(0, args[name].findLastIndex(item => item !== null) + 1) : args[name], type);
    const good = known.filter(args => params.every(param => isValue(param, args)) && keepsPromises(slug, args) && (refusal || keepsRules(rules, args, params))).slice(0, 25);
    if(refusal && good.length < MIN_TESTS) throw refusal;

    const isRectangle = /matrix|grid|board|\bm x n\b|n x n/i.test(text);
    const isTable = params.some(({ type }) => Array.isArray(type) && (type[0] === 'string' || (Array.isArray(type[0]) && !Object.values(rules?.columns ?? {}).length)));
    return {
        ...spec,
        tests: r => {
            const made = [];
            for(let round = 0; !refusal && round < SIZES.length * 2; round++) {
                const size = SIZES[round % SIZES.length];
                for(let tries = 0; tries < 60; tries++) {
                    const args = makeInput(rules, params, r, { size: isTable ? Math.min(size, LONGEST_ROWS) : size, spread: SPREADS[(round + Math.floor(round / SIZES.length)) % 4], isRectangle });
                    if(!keepsRules(rules, args, params) || !keepsPromises(slug, args)) continue;
                    const list = params.map(({ name }) => args[name]);
                    if(JSON.stringify(list, (_, value) => typeof value === 'bigint' ? Number(value) : value).length < MAX_SIZE) made.push(list);
                    break;
                }
            }
            if(made.length + good.length < MIN_TESTS) throw new Error('too few inputs keep the rules');
            return [...good.map(args => params.map(({ name }) => args[name])), ...made];
        }
    };
}

module.exports = { autoSpec };
