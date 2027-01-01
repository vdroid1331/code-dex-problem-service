// Needs a MongoDB that may be emptied: see README.md
const test = require('node:test');
const assert = require('node:assert');

const mongoose = require('mongoose');

const { Post, Problem, ProjectProgress } = require('../models');
const { DiscussionRepository, LearnProgressRepository, ProblemRepository, ProjectProgressRepository } = require('../repositories');
const { parseArticle, parseProject } = require('../utils/learnFiles');
const DiscussionService = require('./discussion.service');
const ProblemService = require('./problem.service');
const ProjectService = require('./project.service');

const url = process.env.TEST_DB_URL;
const ANN = { id: 'ann', username: 'ann', permissions: [] };
const BOB = { id: 'bob', username: 'bob', permissions: [] };
const LINKS = { repoUrl: 'https://example.com/ann/shop', demoUrl: '' };

const articles = [parseArticle('loops', '# Loops\nAlgorithms\nHow often they run\n---\nText')];
const projects = [
    parseProject('shop', `# A Shop
track: Backend
level: easy
hours: 5
skills: HTTP, SQL
Sell things
---
Why
## first: Begin
read: loops
solve: one, not-there
Do it
- [ ] It runs
- [ ] It has a test
## last: End
- [ ] It is ready`),
    parseProject('board', '# A Board\ntrack: Frontend\nlevel: hard\nhours: 9\nskills: CSS\nMove cards\n---\nWhy\n## only: All\n- [ ] Done')
];

test('projects', { skip: !url && 'set TEST_DB_URL' }, async t => {
    const problemRepository = new ProblemRepository();
    const fetchProgress = async () => ({ solved: [], attempted: [] });
    const problemService = new ProblemService(problemRepository, fetchProgress);
    const discussionRepository = new DiscussionRepository();
    const service = new ProjectService({ articles, projects, problemRepository, problemService, learnProgressRepository: new LearnProgressRepository(), projectProgressRepository: new ProjectProgressRepository(), discussionRepository });
    const discussions = new DiscussionService({ discussionRepository, problemService, projectService: service, fetchProgress, notify: () => {} });
    const itemsOf = async user => (await service.get(user, 'shop')).milestones.flatMap(({ checklist }) => checklist);
    const finish = async user => {
        for(const { id } of await itemsOf(user)) await service.saveItem(user, 'shop', id, { isChecked: true });
        await service.saveLinks(user, 'shop', LINKS);
    };
    const show = (user, fields = {}) => discussions.createPost(user, { kind: 'general', topic: 'project', title: 'My shop', body: 'Look', project: 'shop', ...fields });

    t.before(() => mongoose.connect(url, { dbName: 'codedex_project_test' }));
    t.beforeEach(async () => {
        await mongoose.connection.dropDatabase();
        await Promise.all([Post, Problem, ProjectProgress].map(model => model.init().then(() => model.syncIndexes())));
        await Problem.create({ title: 'One', slug: 'one', description: 'd', difficulty: 'easy', status: 'published', testCases: [], codeStubs: [] });
    });
    t.after(async () => {
        await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
    });

    await t.test('the list has pages and filters', async () => {
        const slugs = async query => (await service.list(undefined, query)).projects.map(({ slug }) => slug);
        assert.deepStrictEqual(await slugs({ limit: '1', page: '2' }), ['board']);
        assert.deepStrictEqual(await slugs({ track: 'Backend' }), ['shop']);
        assert.deepStrictEqual(await slugs({ level: 'hard' }), ['board']);
        for(const query of [{ track: 'Cooking' }, { level: ['easy'] }]) await assert.rejects(slugs(query), { statusCode: 400 });
        await assert.rejects(service.get(undefined, 'nothing'), { statusCode: 404 });
    });

    await t.test('guests see everything but progress', async () => {
        const { done, links, postId, milestones: [first] } = await service.get(undefined, 'shop');
        assert.deepStrictEqual([done, links, postId, first.checklist[0].isChecked], [undefined, undefined, undefined, undefined]);
        assert.deepStrictEqual([first.articles.map(({ slug }) => slug), first.problems.map(({ slug }) => slug)], [['loops'], ['one']]); // one of them isn't here
    });

    await t.test('a milestone is done with all its items, and only for this user', async () => {
        const [a, b] = await itemsOf(ANN);
        const done = async user => (await service.list(user, {})).projects[0].done;
        await service.saveItem(ANN, 'shop', a.id, { isChecked: true });
        assert.strictEqual(await done(ANN), 0);
        await Promise.all([1, 2].map(() => service.saveItem(ANN, 'shop', b.id, { isChecked: true })));
        assert.deepStrictEqual([await done(ANN), await done(BOB)], [1, 0]);
        await service.saveItem(ANN, 'shop', a.id, { isChecked: false });
        assert.strictEqual(await done(ANN), 0);
        await assert.rejects(service.saveItem(ANN, 'shop', 'nothing', { isChecked: true }), { statusCode: 404 });
    });

    await t.test('only a finished project can be shown, once, with the links of its author', async () => {
        await assert.rejects(show(ANN), { statusCode: 403 });
        await finish(ANN);
        await service.saveLinks(ANN, 'shop', { repoUrl: '', demoUrl: '' });
        await assert.rejects(show(ANN), { statusCode: 400 }, 'without an address');
        await service.saveLinks(ANN, 'shop', LINKS);
        const post = await show(ANN);
        assert.deepStrictEqual(post.project, { slug: 'shop', title: 'A Shop', ...LINKS });
        assert.strictEqual((await service.get(ANN, 'shop')).postId, post.id);
        await assert.rejects(show(ANN), { statusCode: 409 });
        await finish(BOB);
        await show(BOB);
        await discussions.createPost(ANN, { kind: 'general', title: 'Other', body: 'Text' }); // posts without a project aren't limited to one
        await discussions.createPost(ANN, { kind: 'general', title: 'Another', body: 'Text' });

        const shown = async query => (await discussions.listPosts(undefined, query)).posts.map(({ authorName, project }) => [authorName, project?.repoUrl]);
        assert.deepStrictEqual((await shown({ project: 'shop' })).sort(), [['ann', LINKS.repoUrl], ['bob', LINKS.repoUrl]]);
        await service.saveLinks(ANN, 'shop', { ...LINKS, demoUrl: 'https://example.com/shop' });
        assert.strictEqual((await discussions.getPost(undefined, post.id)).project.demoUrl, 'https://example.com/shop');
        await assert.rejects(service.saveLinks(ANN, 'shop', { repoUrl: '', demoUrl: '' }), { statusCode: 400 }, 'the post needs it');
        await discussions.savePost(ANN, post.id, { title: 'My better shop', body: 'Look', tags: [] });
        assert.strictEqual((await discussions.getPost(undefined, post.id)).project.slug, 'shop');
    });
});
