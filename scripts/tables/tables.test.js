const assert = require('node:assert');
const { readFileSync, readdirSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');

const Problem = require('../../src/models/problem.model');
const { parsePlan } = require('../plans/seedPlans');
const { describeTables, parse } = require('./format');
const tables = require('.');
const sources = ['ml', 'questions', 'systems', 'hr', 'problems', 'backend', 'design'].flatMap(name => require(`../${name}`));

test('problems.json has every problem in source, with solutions in all three languages', async () => {
    const source = readdirSync(join(__dirname, 'source')).flatMap(file => parse(readFileSync(join(__dirname, 'source', file), 'utf8')));
    assert.deepStrictEqual(tables.map(({ problem }) => problem.title).sort(), source.map(({ title }) => title).sort());
    for(const { problem, solutions } of tables) {
        assert.deepStrictEqual(problem.companies, [], problem.title); // seeding needs it
        await new Problem(problem).validate();
        assert.deepStrictEqual(Object.keys(solutions), ['SQL', 'MYSQL', 'PANDAS'], problem.title);
        assert.ok(problem.testCases.length >= 4 && problem.testCases.filter(({ isSample }) => isSample).length === 2, problem.title);
        assert.ok(problem.testCases.some(({ output }) => output.includes('\n')), `${problem.title}: no test has an answer with rows`);
    }
});

test('the columns of a table are read from its SQL', () => {
    assert.deepStrictEqual(describeTables('CREATE TABLE prices (day date, price decimal(8, 2) NOT NULL, PRIMARY KEY (day, price));'), [{
        name: 'prices', key: 'day, price', columns: [{ name: 'day', type: 'date, can be `NULL`' }, { name: 'price', type: 'decimal' }]
    }]);
});

test('the plans of the roles have all problems that were made for them, and nothing unknown', () => {
    const all = [...sources, ...tables].map(({ problem }) => problem);
    const inPlans = new Set(['100-data-engineer', '101-data-analyst', '102-ai-engineer', '103-backend-engineer', '105-ml-engineer', '106-forward-deployed-engineer', '107-mobile-engineer', '108-sde-intern', '109-sde-1', '110-sde-2'].flatMap(name =>
        parsePlan(readFileSync(join(__dirname, `../plans/${name}.md`), 'utf8')).items.map(({ slug }) => slug)));
    // Those from 18401 to 18501 are from an open quiz, and for practice beside the plans
    const made = all.filter(({ number }) => number < 18401 || number > 18501)
        .filter(({ tags }) => tags.some(tag => ['Data Engineering', 'Data Analysis', 'AI Engineering', 'Backend', 'ML Engineering', 'Forward Deployed', 'Mobile Development', 'Software Engineering'].includes(tag))).map(({ slug }) => slug);
    assert.ok(made.length > 200);
    assert.deepStrictEqual(made.filter(slug => !inPlans.has(slug)), []);
    // The plans for software engineers also have problems of LeetCode, which are all in older plans, too
    const ofLeetCode = new Set(readdirSync(join(__dirname, '../plans')).filter(name => /^\d\d-/.test(name))
        .flatMap(name => parsePlan(readFileSync(join(__dirname, '../plans', name), 'utf8')).items.map(({ slug }) => slug)));
    const known = new Set([...all.map(({ slug }) => slug), ...ofLeetCode]);
    assert.deepStrictEqual([...inPlans].filter(slug => !known.has(slug)), []);
});

// Seeding goes by title, so one would overwrite the other
test('no two problems have the same title', () => {
    const numbers = new Map();
    for(const name of ['ml', 'questions', 'systems', 'hr', 'problems', 'backend', 'frontend', 'tables', 'design']) {
        for(const { problem: { slug, number } } of require(`../${name}`)) numbers.set(slug, new Set([...numbers.get(slug) ?? [], number]));
    }
    assert.deepStrictEqual([...numbers].filter(([, found]) => found.size > 1).map(([slug]) => slug), []);
});
