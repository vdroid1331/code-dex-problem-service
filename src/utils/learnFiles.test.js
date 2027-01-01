const test = require('node:test');
const assert = require('node:assert');

const { LOOP_ROLES, PROJECT_TRACKS } = require('codedex-shared/contracts');

const { readPlans } = require('../../scripts/plans/seedPlans');
const { parseArticle, parseLoop, parseProject, parseRoadmap, readLearnFiles } = require('./learnFiles');

const { articles, roadmaps, projects, loops } = readLearnFiles();
const seeded = new Map(['problems', 'questions', 'systems', 'hr', 'ml', 'design', 'tables', 'backend', 'frontend'].flatMap(name => require(`../../scripts/${name}`)).map(({ problem }) => [problem.slug, problem]));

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

test('Every track has two projects, and their milestones lead to problems that exist', () => {
    for(const track of PROJECT_TRACKS) assert.ok(projects.filter(project => project.track === track).length >= 2, track);
    for(const { slug, summary, skills, milestones } of projects) {
        assert.ok(summary.length <= 200 && skills.length >= 3 && milestones.length >= 4, slug);
        for(const { id, solve, checklist } of milestones) {
            assert.ok(checklist.length >= 2, `${slug}/${id}`);
            for(const problem of solve) assert.ok(seeded.has(problem), `${slug}/${id}: ${problem}`);
        }
    }
});

test('Every role has general rounds, and the seed has enough for each round', () => {
    assert.deepStrictEqual(loops.filter(({ role, company }) => role && !company).map(({ role }) => role), LOOP_ROLES);
    for(const field of ['slug', 'title']) assert.strictEqual(new Set(loops.map(loop => loop[field])).size, loops.length);
    const all = [...seeded.values()];
    for(const { slug, summary, rounds } of loops) {
        assert.ok(summary.length <= 500, slug);
        assert.strictEqual(new Set(rounds.map(({ title }) => title)).size, rounds.length, `${slug} has a title twice`);
        for(const { title, questions = [], problems } of rounds) {
            for(const { tag, count } of questions) assert.ok(all.filter(({ kind, tags }) => kind === 'choice' && tags.includes(tag)).length >= count, `${slug}/${title}: ${tag}`);
            if(!problems?.tags) continue;
            const { kind, count, difficulty, tags } = problems;
            const isOfKind = { coding: ({ codeStubs }) => codeStubs?.length > 0, sql: ({ codeStubs }) => codeStubs?.length > 0,
                talk: ({ question }) => question?.type === 'written', design: ({ question }) => question?.type === 'design', page: ({ question }) => question?.type === 'page' }[kind];
            assert.ok(all.filter(problem => isOfKind(problem) && problem.tags.some(tag => tags.includes(tag)) && (!difficulty || problem.difficulty === difficulty)).length >= count, `${slug}/${title}`);
        }
    }
});

test('A loop has rounds with questions, problems and plans', () => {
    const text = '# Acme SDE 1\nrole: SDE 1\ncompany: Acme\nasOf: 2027-01-02\nsource: A guide | https://example.com/a\nAbout it\n\n## Test\nminutes: 60\nquestions: CS Basics 5, Logic 2\nproblems: 2 coding, easy, Arrays, Graphs\nplan: P / Trees\nplan: Q\nTake your time.';
    const { company, sources, rounds: [round] } = parseLoop('acme', text);
    assert.deepStrictEqual([company, sources], ['Acme', [{ title: 'A guide', url: 'https://example.com/a' }]]);
    assert.deepStrictEqual(round, { title: 'Test', minutes: 60, text: 'Take your time.', questions: [{ tag: 'CS Basics', count: 5 }, { tag: 'Logic', count: 2 }],
        problems: { kind: 'coding', count: 2, difficulty: 'easy', tags: ['Arrays', 'Graphs'] }, plans: [{ title: 'P', section: 'Trees' }, { title: 'Q' }] });
    assert.throws(() => parseLoop('acme', text.replace('source:', 'from:')), /also sources/);
    assert.throws(() => parseLoop('acme', text.replace('CS Basics 5', 'CS Basics')), /is not "tag number"/);
    assert.throws(() => parseLoop('acme', text.replace('2 coding', '9 coding')), /is wrong/);
});

test('Mistakes in the files are found', () => {
    assert.throws(() => parseArticle('a', '# Title\nCooking\nSummary\n---\nText'), /needs a title/);
    const { stages: [{ steps: [step] }] } = parseRoadmap('r', '# R\n1 week\nAbout it\n## One\n### a: First\nread: x, y\nplan: P / Trees: and more: 3\nSome *text*');
    assert.deepStrictEqual(step, { id: 'a', title: 'First', after: [], read: ['x', 'y'], solve: [], build: [], plans: [{ title: 'P', section: 'Trees: and more', goal: 3 }], text: 'Some *text*' });
    assert.throws(() => parseRoadmap('r', '# R\n1 week\nAbout\n## One\n### a: First\nplan: P'), /is not "plan/);

    const project = 'track: Backend\nlevel: easy\nhours: 5\nskills: a, b\nAbout it\n---\nText\n## one: First\nsolve: x\nDo it\n- [ ] It works\n> hint: Look here';
    const { track, hours, skills, milestones: [milestone] } = parseProject('p', `# P\n${project}`);
    assert.deepStrictEqual([track, hours, skills, milestone.text, milestone.hints, milestone.checklist.map(({ text }) => text)], ['Backend', 5, ['a', 'b'], 'Do it', ['Look here'], ['It works']]);
    assert.throws(() => parseProject('p', `# P\n${project.replace('- [ ] ', '')}`), /has no checklist/);
    assert.throws(() => parseProject('p', `# P\n${project}\n- [ ] It works`), /twice/);
});
