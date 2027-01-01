// Needs a MongoDB that may be emptied: see README.md
const test = require('node:test');
const assert = require('node:assert');

const mongoose = require('mongoose');

const { LearnProgress, Problem, ProblemList } = require('../models');
const { LearnProgressRepository, ProblemListRepository, ProblemRepository } = require('../repositories');
const { parseArticle, parseRoadmap } = require('../utils/learnFiles');
const LearnService = require('./learn.service');
const ProblemService = require('./problem.service');

const url = process.env.TEST_DB_URL;
const ANN = { id: 'ann', username: 'ann', permissions: [] };

const articles = [
    parseArticle('loops', '# Loops\nAlgorithms\nHow often they run\nquiz: one\n---\nText'),
    parseArticle('maps', '# Maps\nAlgorithms\nFind it at once\n---\nText'),
    parseArticle('tables', '# Tables\nData\nRows and columns\n---\nText')
];
const roadmaps = [parseRoadmap('start', `# Start
1 week
From the beginning
## First
### a: Read
read: loops
solve: one
Begin here.
## Then
### b: Solve
after: a
plan: Plan / Hard: 2
plan: Not imported: 5
### c: Build
after: a
build: shop`)];

test('articles and roadmaps', { skip: !url && 'set TEST_DB_URL' }, async t => {
    let solved;
    const problemRepository = new ProblemRepository();
    const problemService = new ProblemService(problemRepository, async () => solved && { solved, attempted: [] }, async () => []);
    // Two milestones, of which Ann has done all
    const projectService = { getSummaries: async (user, slugs) => slugs.map(slug => ({ slug, milestones: 2, ...(user && { done: 2 }) })) };
    const learn = new LearnService({ articles, roadmaps, projectService, problemRepository, listRepository: new ProblemListRepository(), progressRepository: new LearnProgressRepository(), problemService });
    const steps = async user => (await learn.getRoadmap(user, 'start')).stages.flatMap(({ steps }) => steps);
    let ids;

    // Its own database: test files run at the same time
    t.before(() => mongoose.connect(url, { dbName: 'codedex_learn_test' }));
    t.beforeEach(async () => {
        await mongoose.connection.dropDatabase();
        await Promise.all([LearnProgress, Problem, ProblemList].map(model => model.init().then(() => model.syncIndexes())));
        const added = await Problem.create(['One', 'Two', 'Three', 'Four'].map(title => ({ title, slug: title.toLowerCase(), description: 'd', difficulty: 'easy', status: 'published', testCases: [], codeStubs: [] })));
        ids = added.map(({ id }) => id);
        await ProblemList.create({ title: 'Plan', isPublic: true, items: ids.map((problemId, i) => ({ problemId, section: i === 0 ? 'Easy' : 'Hard' })) });
        solved = [];
    });
    t.after(async () => {
        await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
    });

    await t.test('articles have pages, topics and a search', async () => {
        const titles = async query => (await learn.listArticles(undefined, query)).articles.map(({ title }) => title);
        assert.deepStrictEqual(await titles({ limit: '2', page: '2' }), ['Tables']);
        assert.deepStrictEqual(await titles({ topic: 'Data' }), ['Tables']);
        assert.deepStrictEqual(await titles({ search: 'AT ONCE' }), ['Maps']);
        await assert.rejects(titles({ topic: 'Cooking' }), { statusCode: 400 });
        await assert.rejects(learn.getArticle(undefined, 'nothing'), { statusCode: 404 });
    });

    await t.test('an article shows its quiz, what comes next, and what was read', async () => {
        const guest = await learn.getArticle(undefined, 'loops');
        assert.deepStrictEqual([guest.quiz.map(({ slug }) => slug), guest.next, guest.roadmaps, guest.isRead], [['one'], { slug: 'maps', title: 'Maps' }, [{ slug: 'start', title: 'Start' }], undefined]);
        assert.strictEqual((await learn.getArticle(undefined, 'maps')).next, undefined); // the next one has another topic

        for(const isRead of [true, true, false]) {
            await learn.saveRead(ANN, 'loops', { isRead });
            assert.strictEqual((await learn.getArticle(ANN, 'loops')).isRead, isRead);
        }
        await assert.rejects(learn.saveRead(ANN, 'nothing', { isRead: true }), { statusCode: 404 });
    });

    await t.test('a step is done when all of it is, or when the user knows it already', async () => {
        const progress = async () => (await steps(ANN)).map(({ done, total, isDone }) => [done, total, isDone]);
        assert.deepStrictEqual(await progress(), [[0, 2, false], [0, 2, false], [1, 1, true]]); // without the plan that isn't here
        solved = [ids[0], ids[1], ids[2], ids[3]];
        assert.deepStrictEqual(await progress(), [[1, 2, false], [2, 2, true], [1, 1, true]]); // more than the goal doesn't count
        await learn.saveRead(ANN, 'loops', { isRead: true });
        assert.deepStrictEqual(await progress(), [[2, 2, true], [2, 2, true], [1, 1, true]]);
        assert.strictEqual((await learn.listRoadmaps(ANN, {})).roadmaps[0].done, 3);

        solved = [];
        await learn.saveKnown(ANN, 'start', 'b', { isKnown: true });
        assert.deepStrictEqual(await progress(), [[1, 2, false], [0, 2, true], [1, 1, true]]);
        await assert.rejects(learn.saveKnown(ANN, 'start', 'd', { isKnown: true }), { statusCode: 404 });
    });

    await t.test('guests see the steps without progress', async () => {
        const [first, second] = await steps();
        assert.deepStrictEqual([first.done, first.isDone, first.text, second.after], [undefined, undefined, 'Begin here.', ['a']]);
        assert.deepStrictEqual(second.plans.map(({ title, section, goal }) => [title, section, goal]), [['Plan', { name: 'Hard', start: 1 }, 2]]);
        assert.strictEqual((await learn.listRoadmaps(undefined, {})).roadmaps[0].done, undefined);
    });

    await t.test('nothing is counted while the submission service is down', async () => {
        solved = undefined;
        assert.deepStrictEqual((await steps(ANN)).map(({ done, isDone }) => [done, isDone]), [[undefined, undefined], [undefined, undefined], [undefined, undefined]]);
    });
});
