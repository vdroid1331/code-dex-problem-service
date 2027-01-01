const test = require('node:test');
const assert = require('node:assert');

const { readPlans } = require('../../scripts/plans/seedPlans');
const { parseArticle, parseRoadmap, readLearnFiles } = require('./learnFiles');

const { articles, roadmaps } = readLearnFiles();
const seeded = new Map(['problems', 'questions', 'systems', 'hr', 'tables', 'backend', 'frontend'].flatMap(name => require(`../../scripts/${name}`)).map(({ problem }) => [problem.slug, problem]));

test('Every article has a quiz that can be checked, and its links lead somewhere', () => {
    assert.ok(articles.length >= 40);
    assert.strictEqual(new Set(articles.map(({ slug }) => slug)).size, articles.length);
    for(const { slug, topic, quiz, summary, content } of articles) {
        assert.ok(quiz.length >= 2 || topic === 'Interviews', `${slug} has no quiz`);
        for(const question of quiz) assert.strictEqual(seeded.get(question)?.kind, 'choice', `${slug}: ${question}`);
        assert.ok(summary.length <= 160, slug);
        for(const [, other] of content.matchAll(/\(\/learn\/([^)]+)\)/g)) assert.ok(articles.some(article => article.slug === other), `${slug}: ${other}`);
    }
});

test('Every step of a roadmap has something to do, also without the import', () => {
    const plans = new Map([...readPlans(), ...require('../../scripts/problems/studyPlan').map(({ title, sections }) => ({
        title, items: Object.entries(sections).flatMap(([section, slugs]) => slugs.map(slug => ({ section, slug })))
    }))].map(plan => [plan.title, plan]));
    assert.ok(roadmaps.length >= 13);
    for(const { slug, duration, summary, stages } of roadmaps) {
        assert.ok(duration && summary && stages.length > 1, slug);
        for(const { id, text, read, solve, plans: parts } of stages.flatMap(({ steps }) => steps)) {
            const name = `${slug}/${id}`;
            assert.ok(text, name);
            for(const problem of solve) assert.ok(seeded.has(problem), `${name}: ${problem}`);
            let count = read.length + solve.length;
            for(const { title, section, goal } of parts) {
                const items = plans.get(title)?.items.filter(item => !section || item.section === section) ?? [];
                assert.ok(items.length >= goal, `${name}: ${title} / ${section} has ${items.length}`);
                count += items.filter(item => seeded.has(item.slug)).length;
            }
            assert.ok(count > 0, name);
        }
    }
});

test('Mistakes in the files are found', () => {
    assert.throws(() => parseArticle('a', '# Title\nCooking\nSummary\n---\nText'), /needs a title/);
    const { stages: [{ steps: [step] }] } = parseRoadmap('r', '# R\n1 week\nAbout it\n## One\n### a: First\nread: x, y\nplan: P / Trees: and more: 3\nSome *text*');
    assert.deepStrictEqual(step, { id: 'a', title: 'First', after: [], read: ['x', 'y'], solve: [], plans: [{ title: 'P', section: 'Trees: and more', goal: 3 }], text: 'Some *text*' });
    assert.throws(() => parseRoadmap('r', '# R\n1 week\nAbout\n## One\n### a: First\nplan: P'), /is not "plan/);
});
