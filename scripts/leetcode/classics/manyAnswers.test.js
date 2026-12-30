const test = require('node:test');
const assert = require('node:assert');

const { toCode } = require('./adapters');
const { areRight } = require('./build');
const dynamicTables = require('./dynamicTables');
const hints = require('./hints');
const manyAnswers = require('./manyAnswers');
const pairs = require('./pairs');
const { Random } = require('./random');
const { checkers } = require('./structureSpecs');

const many = (count, item) => `[${Array.from({ length: count }, (_, i) => item(i))}]`;

// [slug, input, expected, right answers, wrong answers]
const ANSWERS = [
    ['gray-code', '2', '[0,1,3,2]', ['[0,2,3,1]'], ['[0,1,2,3]', '[1,0,2,3]', '[0,1,3]']],
    ['beautiful-arrangement-ii', '3 2', '[1,3,2]', ['[3,1,2]'], ['[1,2,3]', '[1,3,3]']],
    ['cracking-the-safe', '2 2', '01100', ['00110', '10011'], ['0110', '00000', '01200']],
    ['custom-sort-string', 'cba abcd', 'cbad', ['dcba', 'cdba'], ['abcd', 'cba']],
    ['split-array-into-fibonacci-sequence', '1101111', '[11,0,11,11]', ['[110,1,111]'], ['[11,0,11,1,1]', '[]', '[1101,111]']],
    ['split-array-into-fibonacci-sequence', '112358130', '[]', ['[]'], ['[1,1,2,3,5,8,130]']],
    ['construct-binary-tree-from-preorder-and-postorder-traversal', '2 1 2 2 2 1', '[1,2]', ['[1,null,2]'], ['[2,1]', '[1,2,2]', '[]']],
    ['sort-array-by-parity', '4 3 1 2 4', '[2,4,3,1]', ['[4,2,1,3]'], ['[3,2,4,1]', '[2,4,1]']],
    ['sort-array-by-parity-ii', '4 4 2 5 7', '[4,5,2,7]', ['[2,7,4,5]'], ['[5,4,2,7]', '[4,5,4,5]']],
    ['three-equal-parts', '4 0 0 0 0', '[0,3]', ['[0,2]', '[1,3]'], ['[0,1]', '[-1,-1]', '[0,4]']],
    ['three-equal-parts', '5 1 0 1 0 1', '[0,3]', ['[0,3]'], ['[1,3]', '[0,2]']],
    ['three-equal-parts', '3 1 1 0', '[-1,-1]', ['[-1,-1]'], ['[0,2]']],
    ['beautiful-array', '4', '[2,1,4,3]', ['[1,3,2,4]'], ['[1,2,3,4]', '[1,3,2]']],
    ['di-string-match', 'IDID', '[0,4,1,3,2]', ['[1,4,0,3,2]'], ['[4,0,1,3,2]', '[0,4,1,3]']],
    ['find-the-shortest-superstring', '2 ab cd', 'abcd', ['cdab'], ['abdc', 'abcdd']],
    ['pancake-sorting', '3 2 1 3', '[2]', ['[2]', '[1,2]', '[3,3,2]'], ['[3]', '[4]', '[]']],
    ['string-without-aaa-or-bbb', '1 2', 'abb', ['bab', 'bba'], ['bb', 'aab']],
    ['string-without-aaa-or-bbb', '3 1', 'aaba', ['abaa'], ['aaab']],
    ['flower-planting-with-no-adjacent', '3 2 2 1 2 2 2 3', '[1,2,1]', ['[4,2,3]'], ['[1,1,2]', '[1,5,1]', '[1,2]']],
    ['longest-duplicate-substring', 'abab1212', 'ab', ['12'], ['ba', 'a', '']],
    ['longest-duplicate-substring', 'abc', '', [''], ['a']],
    ['distant-barcodes', '4 1 1 2 2', '[1,2,1,2]', ['[2,1,2,1]'], ['[1,1,2,2]', '[1,2,1]']],
    ['maximum-nesting-depth-of-two-valid-parentheses-strings', '(())', '[0,1,1,0]', ['[1,0,0,1]'], ['[0,0,0,0]', '[0,0,1,1]', '[0,1]']],
    ['remove-zero-sum-consecutive-nodes-from-linked-list', '5 1 2 -3 3 1', '[3,1]', ['[1,2,1]'], ['[1,2,-3,3,1]', '[4]', '[]']],
    ['reconstruct-a-2-row-binary-matrix', '2 1 3 1 1 1', '[[1,1,0],[0,0,1]]', ['[[0,1,1],[1,0,0]]'], ['[[1,0,0],[0,1,1]]', '[[2,0,0],[0,0,1]]', '[]']],
    ['group-the-people-given-the-group-size-they-belong-to', '3 1 2 2', '[[0],[1,2]]', ['[[2,1],[0]]'], ['[[0,1],[2]]', '[[0],[1],[2]]', '[[0]]']],
    ['find-n-unique-integers-sum-up-to-zero', '3', '[-1,0,1]', ['[5,-7,2]'], ['[0,0,0]', '[1,2,3]', '[1,-1]']],
    ['convert-integer-to-the-sum-of-two-no-zero-integers', '11', '[2,9]', ['[5,6]'], ['[1,10]', '[11,0]', '[5,5]']],
    ['generate-a-string-with-characters-that-have-odd-counts', '4', 'aaab', ['abcd'], ['aabb', 'aaa', 'AAAB']],
    ['balance-a-binary-search-tree', '5 1 null 2 null 3', '[2,1,3]', ['[2,1,3]'], ['[1,null,2,null,3]', '[2,3,1]', '[2,1]']],
    ['convert-sorted-list-to-binary-search-tree', '2 1 2', '[2,1]', ['[1,null,2]'], ['[1,2]', '[1]']],
    ['replace-all-s-to-avoid-consecutive-repeating-characters', 'a?b', 'acb', ['azb'], ['aab', 'a?b', 'cab']],
    ['restore-the-array-from-adjacent-pairs', '2 2 1 2 2 2 3', '[1,2,3]', ['[3,2,1]'], ['[2,1,3]', '[1,2]']],
    ['array-with-elements-not-equal-to-average-of-neighbors', '3 1 2 3', '[1,3,2]', ['[2,1,3]'], ['[1,2,3]', '[3,2,1]', '[1,3]']],
    ['find-unique-binary-string', '2 01 10', '00', ['11'], ['01', '0', '22']],
    ['find-array-given-subset-sums', '2 4 0 1 2 3', '[1,2]', ['[2,1]'], ['[1,3]', '[3]']],
    ['find-missing-observations', '2 3 5 4 2', '[4,4]', ['[2,6]'], ['[1,7]', '[4,3]', '[8]', '[]']],
    ['find-missing-observations', '1 1 6 2', '[]', ['[]'], ['[8,8]']],
    ['valid-arrangement-of-pairs', '3 2 1 2 2 2 1 2 1 3', '[[1,2],[2,1],[1,3]]', ['[[1,2],[2,1],[1,3]]'], ['[[1,3],[1,2],[2,1]]', '[[1,2],[2,1]]']],
    ['find-subsequence-of-length-k-with-the-largest-sum', '4 3 4 3 3 2', '[3,4]', ['[4,3]'], ['[3,3]', '[4,4]', '[4]']],
    ['recover-the-original-array', '4 2 4 6 8', '[3,7]', ['[4,6]', '[7,3]'], ['[2,4]', '[3,6]', '[5]']],
    ['maximum-points-in-an-archery-competition', '1 12 1 0 0 0 0 0 0 0 0 0 0 0', '[0,0,0,0,0,0,0,0,0,0,0,1]', ['[0,0,0,0,0,0,0,0,0,0,0,1]'], ['[0,0,0,0,0,0,0,0,0,0,1,0]', '[0,0,0,0,0,0,0,0,0,0,0,2]']],
    ['subarray-with-elements-greater-than-varying-threshold', '5 6 5 6 5 8 7', '1', ['1', '2', '3'], ['-1', '0', '6']],
    ['subarray-with-elements-greater-than-varying-threshold', '2 1 1 9', '-1', ['-1'], ['1']],
    ['convert-an-array-into-a-2d-array-with-conditions', '3 1 1 2', '[[1,2],[1]]', ['[[1],[2,1]]'], ['[[1,1],[2]]', '[[1],[1],[2]]', '[[1,2]]']],
    ['modify-graph-edge-weights', '3 2 3 0 1 -1 3 1 2 -1 0 2 5', '[[0,1,1],[1,2,4]]', ['[[0,1,2],[2,1,3]]'], ['[[0,1,2],[1,2,2]]', '[[0,1,0],[1,2,5]]', '[]']],
    ['find-a-good-subset-of-the-matrix', '3 2 0 1 2 1 0 2 1 0', '[0,1]', ['[0,2]'], ['[1,2]', '[0]', '[1,0]', '[]']],
    ['neither-minimum-nor-maximum', '4 3 2 1 4', '2', ['3'], ['1', '4', '-1', '5']],
    ['longest-unequal-adjacent-groups-subsequence-i', '3 a b c 3 0 1 1', '["a","b"]', ['["a","c"]'], ['["b","c"]', '["a"]', '["b","a"]']],
    ['longest-unequal-adjacent-groups-subsequence-ii', '3 bab dab cab 3 1 2 2', '["bab","cab"]', ['["bab","dab"]'], ['["dab","cab"]', '["bab"]']],
    ['find-indices-with-index-and-value-difference-i', '4 5 1 4 1 2 4', '[0,3]', ['[3,0]'], ['[0,1]', '[0,4]', '[-1,-1]']],
    ['find-indices-with-index-and-value-difference-ii', '2 1 1 2 4', '[-1,-1]', ['[-1,-1]'], ['[0,1]']],
    ['divide-array-into-arrays-with-max-difference', '6 1 2 2 3 3 1 2', '[[1,1,2],[2,3,3]]', ['[[1,2,3],[1,2,3]]'], ['[[1,1,2,2],[3,3]]', '[[1,1,2]]', '[]']],
    ['construct-2d-grid-matching-graph-layout', '4 4 2 0 1 2 0 2 2 1 3 2 2 3', '[[3,1],[2,0]]', ['[[0,1],[2,3]]'], ['[[0,3],[1,2]]', '[[0,1,2,3]]', '[[0,1]]']],
    ['balanced-k-factor-decomposition', '36 2', '[6,6]', ['[6,6]'], ['[4,9]', '[36]', '[6,5]']],
    ['generate-schedule', '5', '[[0,1]]', ['[[1,0],[3,2],[4,0],[2,3],[0,1],[3,4],[2,1],[4,3],[1,2],[0,4],[3,1],[0,2],[1,3],[2,4],[0,3],[4,2],[3,0],[4,1],[2,0],[1,4]]'], ['[[0,1],[0,2]]', '[]']],
    ['generate-schedule', '3', '[]', ['[]'], ['[[0,1],[1,2],[2,0],[1,0],[2,1],[0,2]]']],
    ['majority-frequency-characters', 'aaabbbccdddde', 'ab', ['ba'], ['a', 'abc']],
    ['create-grid-with-exactly-one-path', '2 2', '["..","#."]', ['[".#",".."]'], ['["..",".."]', '["##","##"]', '[".."]']],
    ['create-grid-with-exactly-k-paths-i', '2 2 2', '["..",".."]', ['["..",".."]'], ['["..","#."]', '[]']],
    ['create-grid-with-exactly-k-paths-i', '1 3 2', '[]', ['[]'], ['["..."]']],
    ['create-grid-with-exactly-k-paths-ii', '2', '["..",".."]', ['["..#","..."]'], ['["."]', '["...","..."]', '[]']],
    ['rearrange-string-to-avoid-character-pair', 'aabc a c', 'cbaa', ['bcaa'], ['aabc', 'cba']],
    ['maximum-product-pair-with-target-sum', '4 5 3 6 2 8', '[0,1]', ['[0,1]'], ['[1,0]', '[2,3]', '[-1,-1]']],
    ['prime-subset-selection-i', '10 10', '[2,3,5]', ['[2,3,5]'], ['[3,5,7]', '[2,3]', '[2,3,4]', '[5,3,2]']],
    ['valid-prefix-sum-rearrangement', '3 1 2 3 3', '[1,3,2]', ['[2,3,1]'], ['[1,2,3]', '[3,1,2]', '[]']],
    ['reformat-the-string', 'a0b1c2', '0a1b2c', ['a0b1c2'], ['ab01c2', '0a1b2', '']],
    ['reformat-the-string', 'abc', '', [''], ['abc']],
    ['find-valid-matrix-given-row-and-column-sums', '2 3 8 2 4 7', '[[3,0],[1,7]]', ['[[1,2],[3,5]]'], ['[[4,-1],[0,8]]', '[[3,0],[0,8]]', '[[3,0]]']],
    ['maximum-split-of-positive-even-integers', '12', '[2,4,6]', ['[6,2,4]'], ['[2,10]', '[4,4,4]', '[2,4,8]']],
    ['stamping-the-sequence', 'abc ababc', '[0,2]', ['[1,0,2]'], ['[2,0]', '[0,3]', '[]']],
    ['wiggle-sort-ii', '4 1 2 3 4', '[1,3,2,4]', ['[2,4,1,3]'], ['[1,2,3,4]', '[4,1,3,2]', '[1,3,2]']]
];
const STRUCTURES = [
    ['listPicks', `4\n1 1 1 2\n400${'\ngetRandom'.repeat(400)}`, '', [many(400, i => i % 4 ? 1 : 2)], [many(400, i => i % 2 + 1), many(400, () => 1), many(400, () => 3), many(3, () => 1)]],
    ['indexPicks', `4\n5 7 5 5\n300${'\npick 5'.repeat(300)}`, '', [many(300, i => [0, 2, 3][i % 3])], [many(300, () => 0), many(300, i => i % 4), '[0]']],
    ['circlePoints', '2\n1\n1\n3', '', ['[[1,1],[3,1],[0,0]]'], ['[[1,1],[3.1,1],[0,0]]', '[[1,1]]', '[[1,1],[1],[0,0]]']],
    ['circlePoints', '1\n0\n0\n2000', '', [many(2000, i => `[${[Math.cos(i * 2.4) * Math.sqrt((i + 0.5) / 2000), Math.sin(i * 2.4) * Math.sqrt((i + 0.5) / 2000)]}]`)], [many(2000, i => `[${[Math.cos(i) * i / 2000, Math.sin(i) * i / 2000]}]`), many(2000, () => '[0,0]')]],
    ['rectanglePoints', `2\n4\n0 0 0 0\n4\n5 5 5 7${'\npick'.repeat(200)}`, '', [many(200, i => ['[0,0]', '[5,5]', '[5,6]', '[5,7]'][i % 4])], [many(200, () => '[0,0]'), many(200, () => '[1,1]'), '[[0,0]]']],
    ['flips', '1\n2\n4\nflip\nflip\nreset\nflip', '', ['[[0,0],[0,1],null,[0,0]]'], ['[[0,0],[0,0],null,[0,0]]', '[[0,0],[0,2],null,[0,0]]', '[[0,0],[0,1],null]']],
    ['flips', `1\n2\n600${'\nflip\nreset'.repeat(300)}`, '', [many(600, i => i % 2 ? 'null' : `[0,${i / 2 % 2}]`)], [many(600, i => i % 2 ? 'null' : '[0,0]')]],
    ['allowedPicks', `4\n1\n2\n300${'\npick'.repeat(300)}`, '', [many(300, i => [0, 1, 3][i % 3])], [many(300, i => i % 4), many(300, () => 0), '[0]']],
    ['sameExpression', '3*4-2*5', '', ['[-,*,*,3,4,2,5]'], ['[*,3,-,null,null,4,*,null,null,2,5]', '[-,*,*,3,4,2,6]', '[]']],
    ['sameExpression', '1+(2-3)', '', ['[+,1,-,null,null,2,3]'], ['[+,1,2]']],
    ['molecules', 'OOHHHH', 'HHOHHO', ['HOHOHH\n'], ['HHHOOH', 'HHO', '']],
    ['meals', '1', '', [many(25, i => `[${Math.floor(i / 5)},${[1, 2, 0, 1, 2][i % 5]},${[1, 1, 3, 2, 2][i % 5]}]`)], ['[]', '[[0,1,1],[0,0,3],[0,1,2]]', many(25, i => `[${Math.floor(i / 5)},${[1, 2, 0, 1, 1][i % 5]},${[1, 1, 3, 2, 2][i % 5]}]`)]],
    ['crossing', '2\n1 2\n2\n1 3\n2\n0 0', '', ['car 1, green B, car 2', 'green B, car 2, green A, car 1'], ['car 1, car 2', 'car 1', 'green A, car 1, green B, car 2']]
];

for(const [name, group, rows] of [['by slug', manyAnswers, ANSWERS], ['of structures', checkers, STRUCTURES]]) {
    test(`checkers ${name} accept every right answer, and no wrong one`, () => {
        assert.deepStrictEqual(new Set(rows.map(([key]) => key)), new Set(Object.keys(group)));
        const cases = rows.flatMap(([key, input, expected, right, wrong]) => [...right.map(answer => [key, input, expected, answer, true]), ...wrong.map(answer => [key, input, expected, answer, false])]);
        const results = areRight(cases.map(([key, input, expected, answer]) => [group[key], input, expected, answer]));
        assert.deepStrictEqual(cases.filter((item, i) => results[i] !== item[4]).map(([key, , , answer, wanted]) => `${key} should be ${wanted}: ${answer.slice(0, 80)}`), []);
    });
}

test('compares more answers than one text can hold', () => {
    const checker = manyAnswers['gray-code'];
    const long = ' '.repeat(3e7);
    assert.deepStrictEqual(areRight([[checker, `1${long}`, '', '[0,1]'], [checker, `1${long}`, '', '[1,0]'], [checker, '1', '', '[0,1]']]), [true, false, true]);
});

test('makes the same tests with the hints every time', () => {
    for(const [slug, { make }] of Object.entries(hints)) if(make) {
        const once = () => JSON.stringify(make(new Random(slug), 5));
        assert.strictEqual(once(), once(), slug);
    }
});

test('has a simple solution of our own next to each fast one', () => {
    assert.ok(pairs.size > 0);
    for(const [slug, solutions] of pairs) assert.ok(solutions.at(-1).isSlow && solutions.every(({ code }) => /def \w+\(|class /.test(code)), slug);
});

test('problems with threads have the languages that have them', () => {
    const { free } = require('./structureSpecs');
    const { codeStubs } = toCode(free.find(({ slug }) => slug === 'print-in-order'));
    assert.deepStrictEqual(codeStubs.map(({ language }) => language).sort(), ['CPP', 'JAVA', 'PYTHON']);
    assert.match(codeStubs.find(({ language }) => language === 'JAVA').startSnippet, /import java\.util\.concurrent\.\*;/);
});

test('dynamic tables have a solution for each database, and rows that fit their columns', () => {
    for(const [slug, { tables, make, solutions, examples, text }] of Object.entries(dynamicTables)) {
        assert.deepStrictEqual(Object.keys(solutions).sort(), ['MYSQL', 'PANDAS', 'SQL'], slug);
        assert.ok(text && examples.length > 0, slug);
        for(const size of [1, 2, 5, 40]) {
            const made = make(new Random(slug), size);
            for(const { name, columns } of made.tables ?? tables) assert.ok((made.rows ?? made)[name].every(row => row.length === columns.length), `${slug} ${name}`);
        }
    }
});
