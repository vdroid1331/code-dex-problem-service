const test = require('node:test');
const assert = require('node:assert');

const Problem = require('./problem.model');

const withTest = (testCase) => new Problem({ title: 'a', description: 'b', testCases: [testCase] });

test('a test case can have empty text, but not a missing input or output', async () => {
    await withTest({ input: '', output: '' }).validate();
    await assert.rejects(withTest({ input: '1' }).validate());
    await assert.rejects(withTest({ output: '1' }).validate());
});
