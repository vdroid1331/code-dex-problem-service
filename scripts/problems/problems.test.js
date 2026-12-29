const test = require('node:test');
const assert = require('node:assert');

const { METHOD_LANGUAGES, TABLE_LANGUAGES } = require('codedex-shared/contracts');

const Problem = require('../../src/models/problem.model');
const problems = require('.');

test('every seeded problem is valid and complete', async () => {
    assert.strictEqual(problems.length, 17);
    for(const { problem, solutions } of problems) {
        await new Problem(problem).validate();
        const languages = problem.tags.includes('Database') ? [...TABLE_LANGUAGES] : METHOD_LANGUAGES;
        assert.deepStrictEqual(problem.codeStubs.map(stub => stub.language), languages);
        assert.deepStrictEqual(Object.keys(solutions), languages);
        assert.ok(problem.testCases.some(({ isSample }) => isSample) && problem.testCases.some(({ isSample }) => !isSample));
    }
});
