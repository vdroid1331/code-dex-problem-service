const test = require('node:test');
const assert = require('node:assert');

const { LANGUAGES, toCode } = require('./adapters');
const { areRight } = require('./build');
const checkers = require('./checkers');
const own = require('./own');
const { Random } = require('./random');
const { statements } = require('./paid');
const paidSpecs = require('./paidSpecs');
const specs = [...require('./specs'), ...paidSpecs];
const threads = require('./threads').objects;

test('describes every problem once, in all languages', () => {
    assert.strictEqual(new Set(specs.map(({ slug }) => slug)).size, specs.length);
    for(const spec of specs) {
        const { names, types, codeStubs } = toCode(spec);
        // Only three languages have threads
        const languages = Object.hasOwn(threads, spec.special) ? ['CPP', 'JAVA', 'PYTHON'] : LANGUAGES;
        assert.deepStrictEqual(codeStubs.map(({ language }) => language).sort(), [...languages].sort(), spec.slug);
        for(const { userSnippet } of codeStubs) assert.ok(userSnippet.trim(), spec.slug);
        assert.strictEqual(names.length, types.length, spec.slug);
        for(const args of spec.samples ?? []) assert.strictEqual(args.length, types.length, `an example of ${spec.slug}`);
    }
});

test('makes the same tests every time', () => {
    for(const spec of specs) {
        const count = toCode(spec).types.length;
        const tests = spec.tests(new Random(spec.slug));
        assert.ok(tests.length + (spec.samples?.length ?? 0) >= 6 || Object.hasOwn(threads, spec.special), spec.slug);
        assert.ok(tests.every(args => args.length === count), spec.slug);
    }
    const make = () => JSON.stringify(specs[0].tests(new Random(specs[0].slug)));
    assert.strictEqual(make(), make());
});

test('has a statement for each problem of paidSpecs.js, without HTML or images', () => {
    for(const { slug } of paidSpecs) assert.ok(statements.has(slug), slug);
    // An address in a statement is part of the problem if it is in backticks
    for(const [slug, { text }] of statements) assert.ok(text && !/&\w+;|https?:|!\[|<(p|div|pre|img|strong|em|ul|li)\b/.test(text.replace(/`https?:[^`]*`/g, '')), slug);
});

test('has examples for each problem with a statement of our own', () => {
    for(const slug of Object.keys(own)) assert.ok(specs.find(spec => spec.slug === slug)?.samples?.length > 0, slug);
});

/** `first`, and then what `item` gives for each of the calls. */
const list = (first, count, item) => `[${[...first, ...Array.from({ length: count }, (_, i) => item(i))].join(',')}]`;

// [checker, input, expected, right answers, wrong answers]
const ANSWERS = [
    ['float', '', '[1.5,2]', ['[1.500001,2.0]', '[1.50000,2]'], ['[1.6,2]', '[1.5]', '[1.5,NaN]', '']],
    ['unordered', '', '[[1,2],[3]]', ['[[3],[1,2]]'], ['[[3],[2,1]]', '[[3]]', '[[3],[3],[1,2]]', 'x']],
    ['unorderedLists', '', '[[1,2],[3]]', ['[[3],[2,1]]'], ['[[3],[1]]', '[[1,2],[3],[3]]', '5', '']],
    ['listsOfUnordered', '', '[[1,2],[3]]', ['[[2,1],[3]]'], ['[[3],[1,2]]', '[[1,2]]']],
    ['courseOrder', '3\n2\n2\n1 0\n2\n2 0', '[0,1,2]', ['[0,2,1]'], ['[1,0,2]', '[0,1]', '[0,1,1]', '[]']],
    ['courseOrder', '2\n2\n2\n1 0\n2\n0 1', '[]', ['[]'], ['[0,1]']],
    ['alienOrder', '3\nba\nbc\nac', 'bac', ['bac'], ['abc', 'cba', 'ba', 'baac', '']],
    ['alienOrder', '3\nx\ny\nx', '', [''], ['xy']],
    ['matrixWithConditions', '2\n1\n2\n1 2\n1\n2\n2 1', '[[0,1],[2,0]]', ['[[0,1],[2,0]]'], ['[[1,0],[0,2]]', '[[2,0],[0,1]]', '[[0,1],[0,0]]', '[]']],
    ['noNeighbors', 'aab', 'aba', ['aba'], ['aab', 'ab', 'abab', '']],
    ['noNeighbors', 'aaab', '', [''], ['aaba']],
    ['happyString', '1\n1\n7', 'ccaccbcc', ['ccbccacc'], ['cccaccbc', 'ccbcc', 'ccbccbcc', 'ccdccacc']],
    ['byFrequency', 'tree', 'eert', ['eetr'], ['tree', 'etre', 'ee', 'reet']],
    ['groupedOrder', '3\n2\n3\n0 0 1\n3\n0\n\n1\n2\n0\n', '[2,0,1]', ['[2,0,1]'], ['[0,2,1]', '[0,1,2]', '[2,0]', '[]']],
    ['balancedTree', '3\n1 2 3', '[2,1,3]', ['[2,1,3]'], ['[1,null,2,null,3]', '[2,3,1]', '[2,1]', '[]']],
    ['searchTree', '', '[2,1,3]', ['[1,null,2,null,3]', '[3,1,null,null,2]'], ['[2,3,1]', '[2,1]', '[2,1,3,4]']],
    ['divisibleSubset', '3\n1 2 3', '[1,2]', ['[1,3]', '[2,1]'], ['[2,3]', '[1]', '[1,4]', '[1,1]']],
    ['supersequence', 'abac\ncab', 'cabac', ['cabac'], ['abacb', 'cabacx', 'caba']],
    ['smallestPairs', '2\n1 1\n2\n1 2\n2', '[[1,1],[1,1]]', ['[[1,1],[1,1]]'], ['[[1,1],[1,2]]', '[[1,1]]', '[[0,2],[1,1]]']],
    ['smallestPairs', '1\n1\n2\n1 2\n2', '[[1,1],[1,2]]', ['[[1,2],[1,1]]'], ['[[1,1],[2,1]]']],
    ['randomizedSet', '4\ninsert 1\ninsert 1\ngetRandom\nremove 1', '[true,false,1,true]', ['[true,false,1,true]'], ['[true,true,1,true]', '[true,false,2,true]', '[true,false,1]', '[1,0,1,1]']],
    ['randomizedSet', `62\ninsert 1\ninsert 2\n${'getRandom\n'.repeat(60)}`.trim(), '', [`[true,true,${Array.from({ length: 60 }, (_, i) => i % 2 + 1)}]`], [`[true,true,${Array(60).fill(1)}]`]],
    ['weightedPicks', '2\n1 3\n1000\n', '', [`[${Array.from({ length: 1000 }, (_, i) => i % 4 === 0 ? 0 : 1)}]`], [`[${Array.from({ length: 1000 }, (_, i) => i % 2)}]`, `[${Array(1000).fill(1)}]`, `[${Array(1000).fill(2)}]`, '[0]']],
    ['abbreviation', 'apple\n1\nblade', 'a4', ['a4'], ['4e', '1p3', '1l3', '5', 'a3', 'b4', 'apple', 'a04', '']],
    ['abbreviation', 'abc\n2\nabd\nxbc', '1b1', [], ['a2', '2c', '3']],
    ['byAbsoluteValue', '3\n2 -2 1', '[1,2,-2]', ['[1,-2,2]'], ['[2,-2,1]', '[1,2,2]', '[1,2]', '']],
    ['encodedString', 'aaaaa', '5[a]', ['5[a]'], ['4[a]', '5[b]', 'aaaaa', '5[a', '']],
    ['encodedString', 'aabcaabcd', '2[aabc]d', ['2[aabc]d'], ['aabcaabcd', '2[aabd]c']],
    ['gridPath', '2\n2\n1 0\n2\n0 2', '[[0,0],[1,0],[0,1],[1,1]]', [], ['[[0,0],[1,0],[0,1],[1,1]]', '[]']],
    ['gridPath', '2\n2\n1 0\n2\n0 0\n1', '[[0,0],[0,1],[1,1],[1,0]]', ['[[0,0],[1,0],[1,1],[0,1]]', '[[1,0],[0,0],[0,1],[1,1]]'], ['[[0,0],[1,1],[0,1],[1,0]]', '[[0,0],[0,1],[1,1]]', '[]']],
    ['gridPath', '1\n3\n1 0 2\n2', '[[0,0],[0,1],[0,2]]', [], ['[[0,2],[0,1],[0,0]]']],
    ['gridPath', '1\n2\n2 1\n2', '[]', ['[]'], ['[[0,0],[0,1]]']],
    ['knightsTour', '3 4 0 0', '[[0,3,6,9],[11,8,1,4],[2,5,10,7]]', ['[[0,3,6,9],[11,8,1,4],[2,5,10,7]]'], ['[[1,3,6,9],[11,8,0,4],[2,5,10,7]]', '[[0,3,6,9],[8,11,1,4],[2,5,10,7]]', '[[0,3,6,9],[11,8,1,4],[2,5,10,6]]', '[[0]]', '']],
    ['phoneDirectory', '2\n6\nget\nget\nget\ncheck 1\nrelease 1\ncheck 1', '[0,1,-1,false,null,true]', ['[1,0,-1,false,null,true]'], ['[0,0,-1,false,null,true]', '[0,2,-1,false,null,true]', '[0,1,1,false,null,true]', '[0,1,-1,true,null,true]', '[0,1,-1,false,null,false]', '[0,1,-1]']],
    ['redTriangle', '2', '[[1,1],[2,1],[2,3]]', ['[[2,3],[1,1],[2,1]]'], ['[[1,1],[2,1],[2,2]]', '[[1,1],[2,1]]', '[[1,1],[2,1],[2,1]]', '[[1,1],[2,1],[3,3]]', '']],
    ['sameOrderGrid', '2\n2\n3 1\n2\n2 5', '[[2,1],[1,2]]', ['[[2,1],[1,2]]'], ['[[1,1],[1,2]]', '[[1,2],[2,1]]', '[[3,1],[1,2]]', '[[2,0],[1,2]]', '[[2,1]]']],
    ['shortestSuperstring', 'aba\nbab', 'abab', ['baba'], ['ababa', 'abba', 'aba', '']],
    ['similarPath', '3\n2\n2\n0 1\n2\n1 2\n3\nAAA\nBBB\nAAA\n2\nAAA\nBBB', '[0,1]', ['[2,1]'], ['[1,0]', '[0,2]', '[0]', '[0,3]', '']],
    ['unorderedResults', '', '[null,[1,2],3]', ['[null,[2,1],3]'], ['[null,[1],3]', '[3,[1,2],null]', '[null,[1,2]]', '']],
    ['apart', 'aabbcc\n3', 'abcabc', ['abcabc', 'cabcab'], ['abccba', 'aabbcc', 'abcab', 'abdabd', '']],
    ['apart', 'aab\n0', 'aab', ['aab', 'baa'], ['ab']],
    ['apart', 'aaa\n2', '', [''], ['aaa']],
    ['lastMarked', '3\n2\n0 2\n2\n0 3\n2\n1 2', '[1,3,3,1]', ['[1,3,3,1]'], ['[1,3,1,1]', '[1,3,3,0]', '[1,3,3]', '[1,3,3,4]', '']],
    ['lastMarked', '3\n2\n0 1\n2\n0 2\n2\n0 3', '[1,2,1,1]', ['[3,3,3,2]'], ['[0,2,1,1]', '[1,1,1,1]']],
    ['wiggle', '3\n1 2 3', '[1,3,2]', ['[2,3,1]'], ['[1,2,3]', '[3,1,2]', '[1,3,3]', '']],
    ['majorityIndex', '7\n0 0 1 0 0 0 0', '0', ['0', '1', '6'], ['2', '-1', '7', '-2', 'x']],
    ['majorityIndex', '6\n0 1 0 1 1 0', '-1', ['-1'], ['0', '1']],
    ['validParentheses', 'a)b(c)d(', 'ab(c)d', ['ab(c)d'], ['a)b(c)', 'ab(c)', 'ab(d)c', 'a)b(cd', '']],
    ['validParentheses', '(a(b(c)d)', '(a(bc)d)', ['a(b(c)d)', '(ab(c)d)'], ['(a(b(c)d', '((abc)d)']],
    ['boardPath', 'zb', 'DDDDD!UUUUUR!', ['DDDDD!UUUUUR!', 'DDDDD!URUUUU!'], ['DDDDD!RUUUUU!', 'DDDDD!UUUUU!', 'DDDDD!UUUUUR', 'DDDDD!UUUUURLR!', '']],
    ['randomizedCollection', '5\ninsert 1\ninsert 1\ninsert 2\nremove 1\ngetRandom', '[true,false,true,true,1]', ['[true,false,true,true,1]', '[true,false,true,true,2]'], ['[true,true,true,true,1]', '[true,false,true,true,3]', '[true,false,true,true]', '[true,false,true,1,1]']],
    // Three of four items are a 1
    ['randomizedCollection', `404\ninsert 1\ninsert 1\ninsert 1\ninsert 2${'\ngetRandom'.repeat(400)}`, '[]', [list(['true', 'false', 'false', 'true'], 400, i => i % 4 ? 1 : 2)], [list(['true', 'false', 'false', 'true'], 400, i => i % 2 ? 1 : 2), list(['true', 'false', 'false', 'true'], 400, () => 1)]],
    ['shuffled', '3\n5 1 9\n2\nshuffle\nreset', '[[5,1,9],[5,1,9]]', ['[[9,1,5],[5,1,9]]', '[[5,1,9],[5,1,9]]'], ['[[9,1,5],[9,1,5]]', '[[9,1,1],[5,1,9]]', '[[9,1,5]]']],
    ['shuffled', `2\n1 2\n300${'\nshuffle'.repeat(300)}`, '[]', [list([], 300, i => i % 2 ? '[1,2]' : '[2,1]')], [list([], 300, () => '[1,2]'), list([], 300, i => i % 6 ? '[1,2]' : '[2,1]')]],
    ['smallestTeam', '2\na\nb\n4\n1\na\n0\n1\nb\n2\na\nc', '[0,2]', ['[2,0]', '[2,3]'], ['[0,3]', '[0,1,2]', '[0]', '[0,4]', '[0,-2]']],
    ['grayCircle', '2 3', '[3,2,0,1]', ['[3,2,0,1]', '[3,1,0,2]'], ['[0,1,3,2]', '[3,0,1,2]', '[3,2,0]', '[3,2,0,0]']],
    ['advantage', '4\n2 7 11 15\n4\n1 10 4 11', '[2,11,7,15]', ['[2,11,7,15]'], ['[2,7,11,15]', '[15,11,7,15]', '[2,11,7]']],
    ['advantage', '2\n1 1\n2\n1 2', '[1,1]', ['[1,1]'], ['[2,2]']],
    ['fairSwap', '2\n1 2\n2\n2 3', '[1,2]', ['[1,2]', '[2,3]'], ['[1,3]', '[2,1]', '[0,1]', '[1]']],
    ['dryLakes', '6\n1 2 0 0 2 1', '[-1,-1,2,1,-1,-1]', ['[-1,-1,2,1,-1,-1]', '[-1,-1,1,2,-1,-1]'], ['[-1,-1,1,1,-1,-1]', '[-1,-1,0,2,-1,-1]', '[-1,-1,1,2,-1]', '[-1,1,1,2,-1,-1]', '[]']],
    ['dryLakes', '3\n1 0 1', '[-1,1,-1]', ['[-1,1,-1]'], ['[-1,5,-1]']],
    ['dryLakes', '2\n1 1', '[]', ['[]'], ['[-1,-1]']],
    ['smallestProduct', '247+38', '2(47+38)', ['2(47+38)'], ['(247+38)', '24(7+3)8', '2(47+39)', '247+38']]
];

test('checkers accept every right answer, and no wrong one', () => {
    assert.deepStrictEqual(new Set(ANSWERS.map(([name]) => name)), new Set(Object.keys(checkers)));
    const cases = ANSWERS.flatMap(([name, input, expected, right, wrong]) => [...right.map(answer => [name, input, expected, answer, true]), ...wrong.map(answer => [name, input, expected, answer, false])]);
    const results = areRight(cases.map(([name, ...rest]) => [checkers[name], ...rest.slice(0, 3)]));
    cases.forEach(([name, , , answer, wanted], i) => assert.strictEqual(results[i], wanted, `${name}: ${answer.slice(0, 80)}`));
});
