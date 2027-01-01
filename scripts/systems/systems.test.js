const assert = require('node:assert');
const { test } = require('node:test');

const { DESIGN_STEP_NAMES, DESIGN_STEPS, questionSchema } = require('codedex-shared/contracts');

const Problem = require('../../src/models/problem.model');
const { findMissingInQuestion } = require('../../src/utils/question');
const { parsePlan } = require('../plans/seedPlans');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const systems = require('.');

test('every question about the design of a system is complete', async () => {
    assert.ok(systems.length >= 30);
    for(const { problem } of systems) {
        const { title, question, editorial } = problem;
        await new Problem(problem).validate();
        questionSchema.parse(question);
        assert.deepStrictEqual(findMissingInQuestion(problem), [], title);
        assert.strictEqual(question.estimates.length, 3, title);
        assert.ok(question.estimates.every(({ text, answer, unit }) => text.endsWith('?') && answer > 0 && unit), title);
        assert.ok(question.checklist.length >= 8, title);
        assert.deepStrictEqual([...editorial.matchAll(/^### (.+)$/gm)].map(([, name]) => name), DESIGN_STEPS.map(step => DESIGN_STEP_NAMES[step]), title);
        assert.strictEqual(editorial.match(/^```mermaid\nflowchart /gm)?.length, 1, title);
    }
});

test('the plan has all of them', () => {
    const { items } = parsePlan(readFileSync(join(__dirname, '../plans/95-system-design.md'), 'utf8'));
    const slugs = new Set(items.map(({ slug }) => slug));
    assert.deepStrictEqual(systems.filter(({ problem }) => !slugs.has(problem.slug)).map(({ problem }) => problem.slug), []);
});
