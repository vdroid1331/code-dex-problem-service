const test = require('node:test');
const assert = require('node:assert');

const { parseSignature } = require('../../src/drivers/signature');
const { meetsConstraints } = require('./constraints');
const { parseLiteral, parseArguments, hasType, toStdin, toStdout } = require('./literals');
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

test('a failing optional language loses its stub, a failing required one removes the problem', () => {
    const testCases = Array.from({ length: 7 }, (_, i) => ({ input: `${i}`, output: `${i}`, isSample: i === 0 }));
    const problem = { slug: 'p', testCases, codeStubs: [{ language: 'CPP' }, { language: 'GO' }] };
    const languages = { CPP: { required: true }, GO: { required: false } };
    const right = { p: testCases.map(item => `=${item.output}\n`) };
    const wrong = { p: testCases.map(() => '=9\n') };

    assert.strictEqual(check(problem, { CPP: right, GO: right }, languages).codeStubs.length, 2);
    assert.deepStrictEqual(check(problem, { CPP: right, GO: wrong }, languages).codeStubs, [{ language: 'CPP' }]);
    assert.deepStrictEqual(check(problem, { CPP: right, GO: {} }, languages).codeStubs, [{ language: 'CPP' }]);
    assert.strictEqual(typeof check(problem, { CPP: wrong, GO: right }, languages), 'string');
});
