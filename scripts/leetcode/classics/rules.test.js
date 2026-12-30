const test = require('node:test');
const assert = require('node:assert');

const { autoSpec } = require('./auto');
const { Random } = require('./random');
const { keepsRules, makeInput, readRules } = require('./rules');

const params = [{ name: 'nums', type: ['int'] }, { name: 'k', type: 'int' }];

test('makes inputs that keep every rule', () => {
    const rules = readRules(['2 <= nums.length <= 50', '-10 <= nums[i] <= 10^3', '1 <= k <= nums.length'], params);
    for(let i = 0; i < 100; i++) {
        const { nums, k } = makeInput(rules, params, new Random(`${i}`), { size: i % 60, spread: ['narrow', 'middle', 'wide'][i % 3] });
        assert.ok(nums.length >= 2 && nums.length <= 50 && nums.every(item => item >= -10n && item <= 1000n));
        assert.ok(k >= 1n && k <= BigInt(nums.length));
        assert.ok(keepsRules(rules, { nums, k }, params));
    }
    assert.ok(!keepsRules(rules, { nums: [1n, 2n], k: 3n }, params));
    assert.ok(!keepsRules(rules, { nums: [1n, 2000n], k: 1n }, params));
});

test('refuses rules that it does not understand', () => {
    assert.throws(() => readRules(['1 <= nums.length <= 5', '1 <= nums[i] <= 5', '1 <= k <= 5', 'The answer is a prime number.'], params));
});

const details = { code_snippets: [
    { lang: 'cpp', code: 'class Solution {\npublic:\n    int count(vector<int>& nums, int k) {\n        \n    }\n};' },
    { lang: 'java', code: 'class Solution {\n    public int count(int[] nums, int k) {\n        \n    }\n}' }
] };
const statement = text => ({ html: `<p>${text}</p><p><strong>Constraints:</strong></p><ul><li><code>1 &lt;= nums.length &lt;= 100</code></li><li><code>1 &lt;= nums[i], k &lt;= 100</code></li></ul>` });

test('describes problems that their constraints explain', () => {
    const spec = autoSpec('made-up', details, statement('Count the numbers above k.'), [{ nums: [1n], k: 1n }], []);
    assert.strictEqual(spec.method, 'count(int[] nums, int k) int');
    assert.ok(spec.tests(new Random('a')).length >= 12);
});

test('leaves out problems that need more care', () => {
    const refuses = (text, reason) => assert.throws(() => autoSpec('made-up', details, statement(text), [], []), reason);
    refuses('Return any of them.', /several right answers/);
    refuses('It is guaranteed that a pair exists.', /promises/);
});
