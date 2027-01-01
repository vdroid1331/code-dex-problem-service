const assert = require('node:assert');
const { existsSync, readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const { CLASS_LANGUAGES, METHOD_LANGUAGES } = require('codedex-shared/contracts');

const Problem = require('../../src/models/problem.model');
const slugify = require('../../src/utils/slugify');
const problems = require('.');
const { readSources } = require('./format');

test('every problem about design is valid and complete', async () => {
    for(const { problem, solutions } of problems) {
        await new Problem(problem).validate();
        assert.deepStrictEqual(problem.codeStubs.map(({ language }) => language).sort(), [...METHOD_LANGUAGES, ...CLASS_LANGUAGES].sort(), problem.title);
        assert.deepStrictEqual(Object.keys(solutions), ['PYTHON', problem.tags[0] === 'Mobile Development' ? 'KOTLIN' : 'JAVA']);
        assert.ok(problem.checklist.length >= 3 && problem.editorial.length > 200, problem.title);
        assert.ok(problem.testCases.some(({ isSample }) => isSample) && problem.testCases.filter(({ isSample }) => !isSample).length >= 3, problem.title);
        if(['Low-Level Design', 'Design Patterns'].includes(problem.tags[0])) assert.match(`${problem.description}\n${problem.editorial}`, /^```mermaid\n/m, problem.title); // these are about the classes
    }
    assert.strictEqual(problems.filter(({ problem }) => problem.tags[0] === 'Low-Level Design').length, 41);
    assert.strictEqual(problems.filter(({ problem }) => problem.tags[0] === 'Design Patterns').length, 23);
    assert.strictEqual(problems.filter(({ problem }) => problem.tags[0] === 'Mobile Development').length, 24);
    assert.strictEqual(problems.filter(({ problem }) => problem.tags[0] === 'Software Engineering').length, 12);
});

test('problems.json was made from what is in source now', () => {
    const shown = ({ title, difficulty, checklist, solutions }) => ({ title, difficulty, checklist, solutions });
    assert.deepStrictEqual(problems.map(({ problem, solutions }) => shown({ ...problem, solutions })), readSources().map(shown));
    for(const [i, { statement }] of readSources().entries()) assert.ok(problems[i].problem.description.startsWith(statement), problems[i].problem.title);
});

// Seeding goes by title, so one would overwrite the other. The file isn't in the repository
const downloaded = path.join(__dirname, '../../data/leetcode.json');
test('no problem about design has the title of a LeetCode problem', { skip: !existsSync(downloaded) }, () => {
    const titles = new Set([...readFileSync(downloaded, 'utf8').matchAll(/"title": ?"([^"]+)"/g)].map(([, title]) => slugify(title)));
    assert.deepStrictEqual(problems.filter(({ problem }) => titles.has(problem.slug)).map(({ problem }) => problem.title), []);
});
