const assert = require('node:assert');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');

const { questionSchema } = require('codedex-shared/contracts');

const Problem = require('../../src/models/problem.model');
const { findMissingInQuestion } = require('../../src/utils/question');
const { parsePlan } = require('../plans/seedPlans');
const hr = require('.');

test('every question about behavior is complete', async () => {
    assert.ok(hr.length >= 70);
    for(const { problem } of hr) {
        const { title, question, editorial } = problem;
        await new Problem(problem).validate();
        questionSchema.parse(question);
        assert.deepStrictEqual(findMissingInQuestion(problem), [], title);
        assert.strictEqual(question.checklist.length, 5, title);
        const parts = editorial.split(/^### /m).slice(1).map(part => part.split('\n\n'));
        assert.deepStrictEqual(parts.map(([name]) => name), ['What it is about', 'A good answer', 'A weak answer', 'Typical mistakes'], title);
        const words = parts[1].slice(1).join(' ').split(/\s+/).length;
        assert.ok(words >= 60 && words <= 180, `${title}: nobody listens to ${words} words`);
        assert.strictEqual(parts[3][1].match(/^- /gm).length, 3, title);
    }
    assert.strictEqual(new Set(hr.map(({ problem }) => problem.slug)).size, hr.length);
});

test('the plan has all of them', () => {
    const { items } = parsePlan(readFileSync(join(__dirname, '../plans/96-behavioral-and-hr.md'), 'utf8'));
    const slugs = new Set(items.map(({ slug }) => slug));
    assert.deepStrictEqual(hr.filter(({ problem }) => !slugs.has(problem.slug)).map(({ problem }) => problem.slug), []);
    assert.strictEqual(items.length, hr.length + 2);
});
