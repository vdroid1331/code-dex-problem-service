// Needs a MongoDB that may be emptied: see README.md
const test = require('node:test');
const assert = require('node:assert');

const mongoose = require('mongoose');

const { Post, Problem, ProjectProgress, ShownWorkspace, Workspace } = require('../models');
const { DiscussionRepository, LearnProgressRepository, ProblemRepository, ProjectProgressRepository, WorkspaceRepository } = require('../repositories');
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
    parseProject('board', '# A Board\ntrack: Frontend\nlevel: hard\nhours: 9\nskills: CSS\nMove cards\n---\nWhy\n## only: All\n- [ ] Done'),
    parseProject('timer', '# A Timer\ntrack: Frontend\nlevel: medium\nhours: 9\nskills: JS\nCount\n---\nWhy\n## page: See it\n## clock: Run it', {
        files: { 'index.html': 'start' }, setup: 's', solution: { 'index.html': 'secret' },
        tests: { page: [{ name: 'It shows', code: 'a' }, { name: 'It fits', code: 'b', width: 400 }], clock: [{ name: 'It runs', code: 'c' }] }
    }),
    parseProject('api', '# An API\ntrack: Backend\nlevel: medium\nhours: 9\nskills: HTTP\nenvironment: node\nrun: node src/main.js\nAnswer\n---\nWhy\n## first: Answer', {
        files: { 'src/main.js': 'start' }, setup: 's', solution: { 'src/main.js': 'secret' },
        tests: { first: [{ name: 'It answers', code: 'a' }, { name: 'It stops', code: 'b' }] }
    })
];

test('projects', { skip: !url && 'set TEST_DB_URL' }, async t => {
    const problemRepository = new ProblemRepository();
    const fetchProgress = async () => ({ solved: [], attempted: [] });
    const problemService = new ProblemService(problemRepository, fetchProgress);
    const discussionRepository = new DiscussionRepository();
    const service = new ProjectService({ articles, projects, problemRepository, problemService, learnProgressRepository: new LearnProgressRepository(), projectProgressRepository: new ProjectProgressRepository(), discussionRepository, workspaceRepository: new WorkspaceRepository() });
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
        await Promise.all([Post, Problem, ProjectProgress, Workspace].map(model => model.init().then(() => model.syncIndexes())));
        await Problem.create({ title: 'One', slug: 'one', description: 'd', difficulty: 'easy', status: 'published', testCases: [], codeStubs: [] });
    });
    t.after(async () => {
        await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
    });

    await t.test('the list has pages and filters', async () => {
        const slugs = async query => (await service.list(undefined, query)).projects.map(({ slug }) => slug);
        assert.deepStrictEqual(await slugs({ kind: 'guided', limit: '1', page: '2' }), ['board']);
        assert.deepStrictEqual(await slugs({ track: 'Backend' }), ['shop', 'api']);
        assert.deepStrictEqual(await slugs({ level: 'hard' }), ['board']);
        for(const query of [{ track: 'Cooking' }, { level: ['easy'] }]) await assert.rejects(slugs(query), { statusCode: 400 });
        await assert.rejects(service.get(undefined, 'nothing'), { statusCode: 404 });
    });

    await t.test('guests see everything but progress', async () => {
        const { done, links, postId, milestones: [first] } = await service.get(undefined, 'shop');
        assert.deepStrictEqual([done, links, postId, first.checklist[0].isChecked], [undefined, undefined, undefined, undefined]);
        assert.deepStrictEqual([first.articles.map(({ slug }) => slug), first.problems.map(({ slug }) => slug)], [['loops'], ['one']]); // one of them isn't here
    });

    await t.test('in the browser, tests are the goals, and the solution stays here', async () => {
        const project = await service.get(undefined, 'timer');
        assert.deepStrictEqual([project.kind, project.workspace], ['browser', { files: { 'index.html': 'start' }, setup: 's' }]);
        assert.ok(!JSON.stringify(project).includes('secret'));
        assert.deepStrictEqual(project.milestones[0].checklist.map(({ text }) => text), project.milestones[0].tests.map(({ name }) => name));
        assert.deepStrictEqual((await service.list(undefined, { kind: 'browser' })).projects.map(({ slug }) => slug), ['timer']);

        const [page, clock] = project.milestones;
        await assert.rejects(service.saveItem(ANN, 'timer', page.checklist[0].id, { isChecked: true }), { statusCode: 400 });
        const passed = page.checklist.map(({ id }) => id);
        await service.saveResults(ANN, 'timer', 'page', { passed: [passed[0], clock.checklist[0].id, 'nothing'] }); // only its own count
        assert.strictEqual((await service.get(ANN, 'timer')).done, 0);
        await service.saveResults(ANN, 'timer', 'page', { passed: [passed[1]] });
        const mine = await service.get(ANN, 'timer');
        assert.deepStrictEqual([mine.done, mine.milestones[1].checklist[0].isChecked], [1, false]);
        await assert.rejects(service.saveResults(ANN, 'timer', 'nothing', { passed }), { statusCode: 404 });
        await assert.rejects(service.saveResults(ANN, 'shop', 'first', { passed }), { statusCode: 400 });
    });

    await t.test('of two tabs, only the one with the last files can save', async () => {
        const save = (version, text, user = ANN) => service.saveWorkspace(user, 'timer', { files: { 'index.html': text, 'src/a.b.js': '' }, version });
        assert.deepStrictEqual(await service.getWorkspace(ANN, 'timer'), { version: 0 });
        const first = await Promise.allSettled([save(0, 'one'), save(0, 'one')]);
        assert.deepStrictEqual(first.map(({ status }) => status).sort(), ['fulfilled', 'rejected']);
        assert.deepStrictEqual(await save(1, 'two'), { version: 2 });
        await assert.rejects(save(1, 'old'), { statusCode: 409 });
        const { files, version } = await service.getWorkspace(ANN, 'timer');
        assert.deepStrictEqual([files, version], [{ 'index.html': 'two', 'src/a.b.js': '' }, 2]);
        assert.deepStrictEqual(await service.getWorkspace(BOB, 'timer'), { version: 0 });
        await service.deleteWorkspace(ANN, 'timer');
        await assert.rejects(save(2, 'from a tab that is still open'), { statusCode: 409 });
        await assert.rejects(service.saveWorkspace(ANN, 'shop', { files: {}, version: 0 }), { statusCode: 400 });
    });

    await t.test('a post has the files as they were', async () => {
        const post = { kind: 'general', topic: 'project', title: 'My timer', body: 'Look', project: 'timer' };
        for(const { id, checklist } of (await service.get(ANN, 'timer')).milestones) await service.saveResults(ANN, 'timer', id, { passed: checklist.map(({ id }) => id) });
        await assert.rejects(discussions.createPost(ANN, post), { statusCode: 400 }); // no files
        const { version } = await service.saveWorkspace(ANN, 'timer', { files: { 'index.html': 'one' }, version: 0 });
        const { id, project } = await discussions.createPost(ANN, post);
        assert.strictEqual(project.kind, 'browser');
        await service.saveWorkspace(ANN, 'timer', { files: { 'index.html': 'two' }, version });
        const shown = async user => (await discussions.getWorkspace(user, id)).files['index.html'];
        assert.strictEqual(await shown(BOB), 'one');
        await discussions.savePost(ANN, id, { title: 'My timer', body: 'Better', tags: [] });
        assert.strictEqual(await shown(undefined), 'two');
        await Post.updateOne({ _id: id }, { isHidden: true });
        await assert.rejects(shown(BOB), { statusCode: 404 });
        await discussions.deletePost(ANN, id);
        assert.strictEqual(await ShownWorkspace.countDocuments(), 0);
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
        assert.deepStrictEqual(post.project, { slug: 'shop', title: 'A Shop', kind: 'guided', ...LINKS });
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

    await t.test('in the sandbox, the judge gets the saved files and decides what is done', async () => {
        const details = await service.get(ANN, 'api');
        assert.deepStrictEqual([details.kind, details.workspace], ['sandbox', { files: { 'src/main.js': 'start' }, setup: 's', sandbox: { environment: 'node', command: 'node src/main.js' } }]);
        assert.deepStrictEqual(service.getRunInfo('api', 'first'), { environment: 'node' });
        assert.throws(() => service.getRunInfo('api', 'second'), { statusCode: 404 });
        assert.throws(() => service.getRunInfo('timer'), { statusCode: 404 });

        const ids = details.milestones[0].checklist.map(({ id }) => id);
        await service.saveWorkspace(ANN, 'api', { files: { 'src/main.js': 'mine' }, version: 0 });
        const run = await service.getRun('api', { userId: 'ann', milestone: 'first' });
        assert.deepStrictEqual(run, { environment: 'node', setup: 's', files: { 'src/main.js': 'mine' }, tests: [{ id: ids[0], code: 'a' }, { id: ids[1], code: 'b' }] });
        const program = await service.getRun('api', { userId: 'bob' });
        assert.deepStrictEqual([program.files, program.tests, program.command], [{ 'src/main.js': 'start' }, [], ['node', 'src/main.js']]);

        await assert.rejects(service.saveResults(ANN, 'api', 'first', { passed: ids }), { statusCode: 400 });
        await service.savePassed('api', 'first', { userId: 'ann', passed: [ids[0], 'unknown'] });
        assert.deepStrictEqual((await service.get(ANN, 'api')).milestones[0].checklist.map(({ isChecked }) => isChecked), [true, false]);
        await assert.rejects(service.savePassed('timer', 'page', { userId: 'ann', passed: [] }), { statusCode: 404 });
    });
});
