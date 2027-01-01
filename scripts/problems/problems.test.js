const test = require('node:test');
const assert = require('node:assert');

const { isTensorLanguage, METHOD_LANGUAGES, SCRIPT_LANGUAGES, TABLE_LANGUAGES } = require('codedex-shared/contracts');

const Problem = require('../../src/models/problem.model');
const problems = require('.');
const studyPlans = require('./studyPlan');

test('every seeded problem is valid and complete', async () => {
    const own = problems.filter(({ problem }) => problem.number < 11001);
    assert.strictEqual(own.length, 39);
    for(const { problem, solutions } of own) {
        await new Problem(problem).validate();
        assert.ok(Array.isArray(problem.companies), `${problem.title}: companies`);
        const languages = problem.tags.includes('Database') ? [...TABLE_LANGUAGES] : problem.tags.includes('Shell') ? [...SCRIPT_LANGUAGES] : METHOD_LANGUAGES;
        assert.deepStrictEqual(problem.codeStubs.map(stub => stub.language), languages);
        assert.deepStrictEqual(Object.keys(solutions), languages);
        assert.ok(problem.testCases.some(({ isSample }) => isSample) && problem.testCases.some(({ isSample }) => !isSample));
    }
});

test('every problem about machine learning is valid and complete', async () => {
    const own = problems.filter(({ problem }) => problem.number > 11000 && problem.number < 17001);
    assert.ok(own.length >= 463);
    for(const { problem, solutions } of own) {
        await new Problem(problem).validate();
        const languages = problem.codeStubs.map(stub => stub.language);
        assert.ok(languages.length > 0 && languages.every((language, i) => isTensorLanguage(language) || (language === 'PYTHON' && i === 0)), problem.title);
        assert.deepStrictEqual(Object.keys(solutions), languages);
        // One of these keeps them away from the problem of the day
        assert.ok(problem.tags.some(tag => ['Machine Learning', 'Data Engineering', 'AI Engineering', 'Forward Deployed'].includes(tag))); // see problemState.js
        assert.ok(problem.testCases.length >= 4 && problem.testCases.filter(({ isSample }) => isSample).length === 2, problem.title);
        const text = problem.description.replace(/```[^]*?```|`[^`\n]+`/g, '');
        assert.ok(problem.editorial && !/(^|[^\\$])\$[^$\n]+\$/.test(text), problem.title); // formulas are ```math blocks
    }
});

test('every seeded problem has a number of its own', () => {
    const numbers = problems.map(({ problem }) => problem.number);
    assert.ok(numbers.every(number => number === 53 || (number > 10000 && number < 20001)));
    assert.strictEqual(new Set(numbers).size, problems.length);
});

test('the study plans only name problems that exist, each once', () => {
    const known = new Set(problems.map(({ problem }) => problem.slug));
    for(const { sections } of studyPlans) {
        const slugs = Object.values(sections).flat();
        assert.deepStrictEqual(slugs.filter(slug => !known.has(slug)), []);
        assert.strictEqual(new Set(slugs).size, slugs.length);
    }
});
