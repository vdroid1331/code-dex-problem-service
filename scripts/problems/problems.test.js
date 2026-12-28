const test = require('node:test');
const assert = require('node:assert');

const { LANGUAGES } = require('codedex-shared/contracts');

const Problem = require('../../src/models/problem.model');
const problems = require('.');

test('every seeded problem is valid and complete', async () => {
    assert.strictEqual(problems.length, 13);
    for(const { problem, solutions } of problems) {
        await new Problem(problem).validate();
        assert.deepStrictEqual(problem.codeStubs.map(stub => stub.language), LANGUAGES);
        assert.deepStrictEqual(Object.keys(solutions), LANGUAGES);
        assert.ok(problem.testCases.some(({ isSample }) => isSample) && problem.testCases.some(({ isSample }) => !isSample));
    }
});
