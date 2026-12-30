const test = require('node:test');
const assert = require('node:assert');

const { parseSignature } = require('../../src/drivers/signature');
const { meetsConstraints } = require('./constraints');
const { parseLiteral, parseArguments, hasType, toStdin, toStdout } = require('./literals');
const { keepsPromises } = require('./promises');
const { check } = require('./verify');

test('reads arguments in JSON and Python style', () => {
    assert.deepStrictEqual(parseArguments('nums = [1,-2], s = "a, b = c", ok = true'), [['nums', [1n, -2n]], ['s', 'a, b = c'], ['ok', true]]);
    assert.deepStrictEqual(parseLiteral("[['a'], [None, True]]"), [['a'], [null, true]]);
});

test('rejects broken values', () => {
    assert.throws(() => parseArguments('s = "ab", t = "baab",'));
    assert.throws(() => parseLiteral('Error: missing argument'));
    assert.throws(() => parseLiteral('[1, 2]]'));
});

test('checks types', () => {
    assert.ok(hasType(2147483647n, 'int'));
    assert.ok(!hasType(2147483648n, 'int'));
    assert.ok(hasType(2147483648n, 'long'));
    assert.ok(!hasType(null, 'int'));
    assert.ok(hasType([1n, null, 2n], 'TreeNode'));
    assert.ok(!hasType([1n, null, null, 2n], 'TreeNode')); // 2 has no parent
});

test('writes stdin and stdout', () => {
    assert.strictEqual(toStdin([[1n, 2n], []], [['int']]), '2\n2\n1 2\n0\n');
    assert.strictEqual(toStdin(['a b', ''], ['string']), '2\na b\n');
    assert.strictEqual(toStdout('a"b'), 'a"b');
    assert.strictEqual(toStdout(['a"b', 'c']), '["a\\"b","c"]');
});

test('applies the constraints it understands', () => {
    const constraints = ['1 <= nums.length <= 10^5', '-10^9 <= nums[i] <= 2^31 - 1', 'n == nums.length', 's consists of lowercase English letters.', 'The answer exists.'];
    assert.ok(meetsConstraints(constraints, { nums: [5n], s: 'abc' }));
    assert.ok(!meetsConstraints(constraints, { nums: [], s: 'abc' }));
    assert.ok(!meetsConstraints(constraints, { nums: [2147483648n], s: 'abc' }));
    assert.ok(!meetsConstraints(constraints, { nums: [5n], s: 'Abc' }));
});

test('reads the method from the stubs', () => {
    const cpp = 'class Solution {\npublic:\n    vector<long long> f(vector<vector<int>>& grid, TreeNode* root) {\n        \n    }\n};';
    const java = 'class Solution {\n    public long[] f(int[][] grid, TreeNode root) {\n        \n    }\n}';
    const signature = parseSignature(cpp, java);
    assert.deepStrictEqual(signature.returns, ['long']);
    assert.deepStrictEqual(signature.params.map(param => param.type), [[['int']], 'TreeNode']);
    assert.throws(() => parseSignature(cpp, java.replace('long[]', 'int[]')));
});

/** What the rules say about arguments that are written like in the dataset. */
const allows = (rules, input, types = {}, statement = '') => meetsConstraints([rules].flat(), Object.fromEntries(parseArguments(input)), types, statement);

test('compares what belongs together', () => {
    assert.ok(allows('n == s.length == t.length', 'n = 2, s = "ab", t = "cd"'));
    assert.ok(!allows('n == s.length == t.length', 'n = 2, s = "ab", t = "c"'));
    assert.ok(!allows(['m == grid.length', '1 <= k <= m'], 'grid = [[1],[2]], k = 3'));
    assert.ok(!allows('nums2.length == nums1.length - 2', 'nums1 = [1,2,3], nums2 = [1,2]'));
    assert.ok(allows('0 <= start[i] < end[i]', 'start = [1,5], end = [2,6]'));
    assert.ok(!allows('0 <= start[i] < end[i]', 'start = [1,7], end = [2,6]'));
    const statement = 'edges[i] = [ui, vi] connects ui and vi';
    assert.ok(allows('0 <= ui < vi < n', 'n = 4, edges = [[0,1],[2,3]]', {}, statement));
    assert.ok(!allows('0 <= ui < vi < n', 'n = 4, edges = [[0,1],[3,2]]', {}, statement));
});

test('leaves rules alone that are about single items', () => {
    assert.ok(allows(['isConnected[i][i] == 1', 'isConnected[i][j] == isConnected[j][i]', 'manager[headID] == -1'], 'isConnected = [[1,0],[0,1]], manager = [-1,0], headID = 0'));
});

test('checks which characters are used', () => {
    const letters = 's and t consist of lowercase English letters and spaces.';
    assert.ok(allows(letters, 's = "a b", t = "c"'));
    assert.ok(!allows(letters, 's = "a b", t = "C"'));
    assert.ok(!allows("s[i] is either '0' or '1'.", 's = "012"'));
    assert.ok(!allows('grid[i][j] is either 0 or 1.', 'grid = [[0,1],[2,0]]'));
    assert.ok(allows('s consists of something else', 's = "012"'));
});

test('checks what has to be unique, sorted or a tree', () => {
    assert.ok(!allows('All the values of nums are unique.', 'nums = [1,2,1]'));
    assert.ok(!allows('All strings in words have the same length.', 'words = ["a","bc"]'));
    assert.ok(!allows('nums is sorted in non-decreasing order.', 'nums = [1,3,2]'));
    assert.ok(allows('nums is sorted in non-decreasing order.', 'nums = [1,2,2]'));
    const tree = { root: 'TreeNode' };
    assert.ok(allows('root is a valid binary search tree.', 'root = [5,3,8,null,4]', tree));
    assert.ok(!allows('root is a valid binary search tree.', 'root = [5,3,8,null,6]', tree));
    assert.ok(!allows('The number of nodes in the tree is in the range [1, 2^1].', 'root = [5,3,8,null,6]', tree));
    assert.ok(allows('The input is generated such that edges represents a valid tree.', 'edges = [[0,1],[1,2]]'));
    assert.ok(!allows('The input is generated such that edges represents a valid tree.', 'edges = [[0,1],[1,2],[2,0]]'));
});

test('checks what single problems promise', () => {
    const keeps = (slug, input) => keepsPromises(slug, Object.fromEntries(parseArguments(input)));
    assert.ok(keeps('two-sum', 'nums = [3,3], target = 6'));
    assert.ok(!keeps('two-sum', 'nums = [-1,0,1,2,-2], target = 0'));
    assert.ok(!keeps('two-sum-ii-input-array-is-sorted', 'numbers = [1,2,3,4], target = 5'));
    assert.ok(keeps('3sum-closest', 'nums = [-1,2,1,-4], target = 1'));
    assert.ok(!keeps('3sum-closest', 'nums = [0,0,0,2], target = 1'));
    assert.ok(keeps('minimum-window-substring', 's = "ADOBECODEBANC", t = "ABC"'));
    assert.ok(!keeps('minimum-window-substring', 's = "abcba", t = "ab"'));
    assert.ok(!keeps('majority-element', 'nums = [1,2]'));
    assert.ok(!keeps('single-number', 'nums = [1,1,2,3]'));
    assert.ok(keeps('solve-the-equation', 'equation = "2x=x"') && keeps('solve-the-equation', 'equation = "x+5-3+x=6+x-2"') && keeps('solve-the-equation', 'equation = "x=x+2"'));
    assert.ok(!keeps('solve-the-equation', 'equation = "-5x+10=15x-20"'));
    assert.ok(keeps('minimum-number-of-operations-to-make-arrays-similar', 'nums = [8,12,6], target = [2,14,10]'));
    assert.ok(!keeps('minimum-number-of-operations-to-make-arrays-similar', 'nums = [4,6,8], target = [2,4,6]'));
    assert.ok(!keeps('apply-discount-to-prices', 'sentence = "a $012 b", discount = 5') && keeps('apply-discount-to-prices', 'sentence = "$10 0 $0a", discount = 5'));
    assert.ok(keeps('any-other-problem', 'nums = []'));
});

const testCases = Array.from({ length: 11 }, (_, i) => ({ input: `${i}`, output: `${i}`, isSample: i === 0 }));
const problem = { slug: 'p', testCases, codeStubs: [{ language: 'CPP' }, { language: 'GO' }] };
const languages = { CPP: { required: true, canVote: true }, GO: { canVote: true } };
const right = testCases.map(({ output }) => `=${output}\n`);
const except = (index, output) => right.with(index, output);
const checkWith = (solutions, checked) => check(problem, Object.entries(solutions).flatMap(([language, all]) => all.map(outputs => ({ language, outputs }))), checked, languages);
const languagesOf = ({ codeStubs }) => codeStubs.map(({ language }) => language);

test('a language needs a right solution, or a driver that was checked', () => {
    const wrong = testCases.map(() => '=99\n');
    assert.deepStrictEqual(languagesOf(checkWith({ CPP: [right], GO: [right] })), ['CPP', 'GO']);
    assert.deepStrictEqual(languagesOf(checkWith({ CPP: [right], GO: [wrong] })), ['CPP']);
    assert.deepStrictEqual(languagesOf(checkWith({ CPP: [right] })), ['CPP']);
    assert.deepStrictEqual(languagesOf(checkWith({ CPP: [right] }, ['GO'])), ['CPP', 'GO']);
    assert.strictEqual(typeof checkWith({ CPP: [wrong], GO: [right] }), 'string');
});

test('drops a test that right solutions disagree on, or that is too slow for all of them', () => {
    const inputs = result => result.testCases.map(({ input }) => input);
    assert.ok(!inputs(checkWith({ CPP: [right, except(3, '=99')] })).includes('3'));
    assert.ok(!inputs(checkWith({ CPP: [right], GO: [except(3, '!exit 2')] })).includes('3'));
    assert.ok(inputs(checkWith({ CPP: [right, except(3, '!timeout')] })).includes('3'));
    assert.ok(!inputs(checkWith({ CPP: [except(3, '!timeout')] })).includes('3'));
    assert.strictEqual(checkWith({ CPP: [right, right], GO: [right] }).testCases.length, 11);
    // Not right enough to vote, but too many agree
    const doubtful = right.map((output, i) => i > 6 ? '=99' : output);
    assert.strictEqual(checkWith({ CPP: [right], GO: [doubtful] }).testCases.length, 7);
});
