// Needs a MongoDB that may be emptied: see README.md
const test = require('node:test');
const assert = require('node:assert');

const { MAX_LISTS } = require('codedex-shared/contracts');
const mongoose = require('mongoose');

const { DailyProblem, MyProblem, Problem, ProblemList } = require('../models');
const { DailyProblemRepository, MyProblemRepository, ProblemListRepository, ProblemRepository } = require('../repositories');
const DailyProblemService = require('./dailyProblem.service');
const MyProblemService = require('./myProblem.service');
const ProblemListService = require('./problemList.service');
const ProblemService = require('./problem.service');

const url = process.env.TEST_DB_URL;

const ANN = { id: 'ann', username: 'ann', permissions: [] };
const BOB = { id: 'bob', username: 'bob', permissions: [] };
const MODERATOR = { id: 'mod', username: 'mod', permissions: ['discussion:moderate'] };
const ADMIN = { id: 'admin', username: 'admin', permissions: ['problem:publish'] };

test('the daily problem, notes and lists', { skip: !url && 'set TEST_DB_URL' }, async t => {
    let ids, solved, entries;
    const problemRepository = new ProblemRepository();
    const myProblemRepository = new MyProblemRepository();
    const problemService = new ProblemService(problemRepository, async () => ({ solved, attempted: [] }), id => myProblemRepository.getBookmarks(id));
    const daily = new DailyProblemService({ dailyRepository: new DailyProblemRepository(), problemRepository, problemService });
    const mine = new MyProblemService({ myProblemRepository, problemService });
    const lists = new ProblemListService({
        listRepository: new ProblemListRepository(), problemService, audit: async entry => void entries.push(`${entry.actorId} ${entry.action}`)
    });

    // Its own database: test files run at the same time
    t.before(() => mongoose.connect(url, { dbName: 'codedex_practice_test' }));
    t.beforeEach(async () => {
        await mongoose.connection.dropDatabase();
        await Promise.all([DailyProblem, MyProblem, Problem, ProblemList].map(model => model.init().then(() => model.syncIndexes())));
        const problem = (title, status) => ({ title, slug: title.toLowerCase(), description: 'd', difficulty: 'easy', status, testCases: [], codeStubs: [] });
        const added = await Problem.create([problem('One', 'published'), problem('Two', 'published'), problem('Three', 'published'), problem('Draft', 'draft')]);
        ids = added.map(({ id }) => id);
        [solved, entries] = [[ids[0]], []];
    });
    t.after(async () => {
        await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
    });

    await t.test('finds the page of a problem, those next to it, and a random one', async () => {
        const [one, two, three, draft] = ids;
        for(const [id, number] of [[one, 30], [two, 10], [three, 20], [draft, 15]]) await Problem.updateOne({ _id: id }, { number });
        await Problem.updateOne({ _id: three }, { difficulty: 'hard' });
        const titles = ({ problems }) => problems.map(({ title }) => title);
        const around = async (id, query, user) => Object.values(await problemService.getNeighbors(id, query, user)).map(problem => problem?.title);

        assert.deepStrictEqual(titles(await problemService.getProblems({})), ['Two', 'Three', 'One']);
        assert.deepStrictEqual(titles(await problemService.getProblems({ sort: '-number' })), ['One', 'Three', 'Two']);
        assert.deepStrictEqual(titles(await problemService.getProblems({ sort: 'title' })), ['One', 'Three', 'Two']);
        for(const [near, sort, page] of [[two, 'number', 1], [three, 'number', 2], [one, 'number', 3], [one, '-number', 1], [two, 'title', 3]]) {
            const { problems, pagination } = await problemService.getProblems({ near, sort, limit: '1' });
            assert.deepStrictEqual([pagination.page, String(problems[0]._id)], [page, near]);
        }
        // One isn't hard, so it is where the list ends
        assert.deepStrictEqual(titles(await problemService.getProblems({ near: one, difficulty: 'hard', limit: '1' })), ['Three']);
        assert.strictEqual((await problemService.getProblems({ near: one, difficulty: 'medium' })).pagination.page, 1);

        assert.deepStrictEqual(await around(three, {}), ['Two', 'One']);
        assert.deepStrictEqual(await around(three, { sort: '-number' }), ['One', 'Two']);
        assert.deepStrictEqual(await around(two, {}), [undefined, 'Three']);
        assert.deepStrictEqual(await around(two, { difficulty: 'easy' }), [undefined, 'One']);
        assert.deepStrictEqual(await around(three, { progress: 'todo' }, ANN), ['Two', undefined]);
        for(const id of [draft, 'x', '0'.repeat(24)]) {
            await assert.rejects(problemService.getNeighbors(id, {}), { statusCode: 404 });
            await assert.rejects(problemService.getProblems({ near: id }), { statusCode: 404 });
        }

        for(let i = 0; i < 10; i++) assert.strictEqual((await problemService.getRandom({ exclude: one, difficulty: 'easy' })).title, 'Two');
        assert.strictEqual(await problemService.getRandom({ exclude: three, difficulty: 'hard' }), undefined);
    });

    await t.test('companies are for premium, and interviews get new problems first', async () => {
        const PREMIUM = { ...ANN, permissions: ['premium:use'] };
        const test = { input: '', output: '', isSample: true };
        const stub = language => [{ language }];
        await Problem.updateMany({}, { testCases: [test], codeStubs: stub('C'), companies: ['Acme'] });
        await Problem.updateOne({ _id: ids[1] }, { companies: ['Acme', 'Hooli'], difficulty: 'hard' });
        await Problem.updateOne({ _id: ids[2] }, { codeStubs: stub('MYSQL') });

        assert.deepStrictEqual(await problemService.getCompanies(), [{ name: 'Acme', count: 3 }, { name: 'Hooli', count: 1 }]);
        await assert.rejects(problemService.getProblems({ company: 'Hooli' }), { statusCode: 401 });
        await assert.rejects(problemService.getProblems({ company: 'Hooli' }, ANN), { statusCode: 403 });
        assert.deepStrictEqual((await problemService.getProblems({ company: 'Hooli' }, PREMIUM)).problems.map(({ title }) => title), ['Two']);
        assert.deepStrictEqual([...await problemService.getCompaniesOf(PREMIUM, ids[1])], ['Acme', 'Hooli']);
        await assert.rejects(problemService.getCompaniesOf(ANN, ids[1]), { statusCode: 403 });
        await assert.rejects(problemService.getCompaniesOf(PREMIUM, ids[3]), { statusCode: 404 });

        const pick = async options => (await problemService.pick({ kind: 'coding', count: 1, solved: [], exclude: [], ...options })).map(({ title }) => title);
        assert.deepStrictEqual(await pick({ solved: [ids[0]] }), ['Two']);
        assert.deepStrictEqual(await pick({ solved: [ids[0]], count: 4 }), ['One', 'Two'], 'the solved one too, and the easiest first');
        assert.deepStrictEqual(await pick({ solved: [ids[0]], exclude: [ids[0]], count: 4 }), ['Two']);
        assert.deepStrictEqual(await pick({ kind: 'sql', count: 4 }), ['Three']);
        assert.deepStrictEqual(await pick({ difficulty: 'easy', company: 'Hooli' }), []);
        // Left out otherwise, as they need more than algorithms
        await Problem.updateOne({ _id: ids[0] }, { tags: ['Low-Level Design'] });
        assert.deepStrictEqual([await pick({ count: 4 }), await pick({ count: 4, tags: ['Low-Level Design', 'Graphs'] })], [['Two'], ['One']]);
        await Problem.updateOne({ _id: ids[0] }, { tags: [] });
        await Problem.updateOne({ _id: ids[2] }, { codeStubs: stub('BASH') });
        assert.deepStrictEqual([await pick({ kind: 'sql', count: 4 }), await pick({ count: 4 })], [[], ['One', 'Two']], 'scripts are for neither');
    });

    await t.test('everyone gets the same daily problem, and none comes back too early', async () => {
        const day = (n, user) => daily.getToday(user, Date.UTC(2026, 11, n, 18, 29));
        const first = await Promise.all(Array.from({ length: 10 }, () => day(1)));
        assert.strictEqual(new Set(first.map(({ problem }) => problem.title)).size, 1);
        assert.deepStrictEqual([first[0].date, first[0].endsAt, first[0].problem.progress], ['2026-12-01', '2026-12-01T18:30:00.000Z', undefined]);
        assert.strictEqual((await daily.getToday(undefined, Date.parse(first[0].endsAt))).date, '2026-12-02', 'the next one starts when it ends');
        assert.ok((await day(1, ANN)).problem.progress);
        assert.deepStrictEqual([await daily.getIdOf('2026-12-01'), await daily.getIdOf('2026-11-30')], [String(first[0].problem._id), undefined]);

        const titles = [first[0], await day(2), await day(3), await day(4)].map(({ problem }) => problem.title);
        assert.deepStrictEqual([...titles.slice(0, 3)].sort(), ['One', 'Three', 'Two']);
        assert.strictEqual(titles[3], titles[0]);

        await Problem.updateOne({ title: titles[3] }, { status: 'archived', publishedVersion: 1 });
        assert.strictEqual((await day(4)).problem.title, titles[1], 'archived during the day');
        await Problem.updateMany({}, { status: 'draft' });
        await assert.rejects(day(5), { statusCode: 404 });
    });

    await t.test('notes and bookmarks are only for the user', async () => {
        await Promise.all([mine.saveNote(ANN, 'one', { note: 'Use a map' }), mine.saveBookmark(ANN, 'one', { isBookmarked: true })]);
        await mine.saveNote(ANN, ids[1], { note: 'Sort it' });
        assert.deepStrictEqual(await mine.get(ANN, ids[0]), { isBookmarked: true, note: 'Use a map', ticked: [] });
        assert.deepStrictEqual(await mine.get(BOB, 'one'), { isBookmarked: false, note: '', ticked: [] });
        await assert.rejects(mine.saveNote(ANN, 'draft', { note: 'x' }), { statusCode: 404 });

        const { notes, pagination } = await mine.listNotes(ANN, { limit: '1' });
        assert.deepStrictEqual([notes.map(({ problem, preview }) => [problem.title, preview]), pagination.total], [[['Two', 'Sort it']], 2]);
        const find = async (user, query = {}) => (await problemService.getProblems({ bookmarked: 'true', ...query }, user)).problems.map(({ title }) => title);
        assert.deepStrictEqual([await find(ANN), await find(BOB), await find(ANN, { progress: 'todo' })], [['One'], [], []]);
        await assert.rejects(find(undefined), { statusCode: 401 });

        await mine.saveNote(ANN, 'one', { note: '  ' });
        await mine.saveBookmark(ANN, 'one', { isBookmarked: false });
        assert.deepStrictEqual(await mine.get(ANN, 'one'), { isBookmarked: false, note: '', ticked: [] });
        assert.strictEqual((await mine.listNotes(ANN, {})).pagination.total, 1);
    });

    await t.test('a checklist can be ticked, and is no secret', async () => {
        await Problem.updateOne({ _id: ids[0] }, { checklist: ['One class for each job', 'No global state'] });
        assert.deepStrictEqual((await problemService.getProblem('one')).checklist, ['One class for each job', 'No global state']);
        assert.ok(!('checklist' in await problemService.getProblem('two')));
        await mine.saveChecklist(ANN, 'one', { ticked: [1, 0, 1] });
        assert.deepStrictEqual([(await mine.get(ANN, 'one')).ticked, (await mine.get(BOB, 'one')).ticked], [[1, 0], []]);
        for(const [id, ticked] of [['one', [2]], ['two', [0]]]) await assert.rejects(mine.saveChecklist(ANN, id, { ticked }), { statusCode: 400 });
        await mine.saveChecklist(ANN, 'one', { ticked: [] });
        assert.deepStrictEqual((await mine.get(ANN, 'one')).ticked, []);
    });

    await t.test('a list has pages, sections and progress, and a private one is invisible', async () => {
        const { id } = await lists.create(ANN, { title: 'Plan', description: '', isPublic: false });
        const items = [{ problemId: ids[1], section: 'Week 1' }, { problemId: ids[0], section: 'Week 2' }];
        await lists.save(ANN, id, { title: 'Plan', description: '', isPublic: false, baseVersion: 1, items });
        await lists.addProblem(ANN, id, ids[2]);
        await lists.addProblem(ANN, id, ids[2]);
        const { list, pagination } = await lists.get(ANN, id, { page: '2', limit: '2' });
        assert.deepStrictEqual(list.problems.map(({ title, section }) => [title, section]), [['Three', 'Week 2']]);
        assert.deepStrictEqual([list.count, list.solved, list.mayEdit, pagination.totalPages], [3, 1, true, 2]);
        assert.deepStrictEqual(list.sections.map(({ name, start, count }) => [name, start, count]), [['Week 1', 0, 1], ['Week 2', 1, 2]]);
        assert.deepStrictEqual([list.sections.reduce((sum, { solved }) => sum + solved, 0), list.missing], [1, undefined]);
        assert.strictEqual((await lists.list(ANN, { kind: 'mine', problemId: ids[2] })).lists[0].hasProblem, true);
        await lists.removeProblem(ANN, id, ids[2]);

        await assert.rejects(lists.addProblem(ANN, id, ids[3]), { statusCode: 404 }, 'a draft');
        await assert.rejects(lists.save(ANN, id, { title: 'Old', description: '', isPublic: true, baseVersion: 1, items }), { statusCode: 409 });
        for(const user of [undefined, BOB, ADMIN, MODERATOR]) await assert.rejects(lists.get(user, id, {}), { statusCode: 404 });
        await assert.rejects(lists.delete(BOB, id), { statusCode: 404 });
        await assert.rejects(lists.setCurated(ADMIN, id, { isCurated: true }), { statusCode: 404 });

        await lists.save(ANN, id, { title: 'Plan', description: '', isPublic: true, baseVersion: 4, items });
        const guest = (await lists.get(undefined, id, {})).list;
        assert.deepStrictEqual([guest.count, guest.solved, guest.isOwn, guest.mayEdit, guest.ownerName], [2, undefined, false, false, 'ann']);
        await assert.rejects(lists.delete(BOB, id), { statusCode: 403 });
        assert.deepStrictEqual(entries, []);
    });

    await t.test('admins recommend lists, moderators hide them', async () => {
        const { id } = await lists.create(ANN, { title: 'Good (one)', description: '', isPublic: true });
        const titles = async (kind, search) => (await lists.list(undefined, { kind, search })).lists.map(({ title }) => title);
        await assert.rejects(lists.setCurated(ANN, id, { isCurated: true }), { statusCode: 403 });
        await lists.setCurated(ADMIN, id, { isCurated: true });
        const recent = { asOf: '2026-12-20', reported: 10, patterns: [{ topic: 'Array', share: 50 }] };
        await ProblemList.updateOne({ _id: id }, { recent });
        assert.deepStrictEqual([await titles('curated'), await titles('recent')], [[], ['Good (one)']]);
        assert.deepStrictEqual((await lists.get(undefined, id, {})).list.recent, recent);
        await ProblemList.updateOne({ _id: id }, { $unset: { recent: 1 } });
        assert.deepStrictEqual([await titles('curated', '(ONE'), await titles('public')], [['Good (one)'], []]);
        await lists.addProblem(ADMIN, id, ids[0]);
        assert.strictEqual((await lists.get(undefined, id, {})).list.isCurated, true);
        await lists.addProblem(ANN, id, ids[1]);
        assert.strictEqual((await lists.get(undefined, id, {})).list.isCurated, false, 'nobody checked what the owner added');

        await assert.rejects(lists.setHidden(ADMIN, id, { isHidden: true }), { statusCode: 403 });
        await lists.setHidden(MODERATOR, id, { isHidden: true });
        assert.deepStrictEqual(await titles('public'), []);
        await assert.rejects(lists.get(BOB, id, {}), { statusCode: 404 });
        assert.strictEqual((await lists.get(ANN, id, {})).list.isHidden, true);
        await lists.setHidden(MODERATOR, id, { isHidden: false });
        assert.deepStrictEqual(await titles('public'), ['Good (one)']);
        assert.deepStrictEqual(entries, ['admin list.curate', 'admin list.save', 'mod list.hide', 'mod list.hide']);
    });

    await t.test('nobody fills the database with lists', async () => {
        await ProblemList.insertMany(Array.from({ length: MAX_LISTS }, () => ({ ownerId: 'ann', title: 'x' })));
        await assert.rejects(lists.create(ANN, { title: 'One more', description: '', isPublic: false }), { statusCode: 409 });
        await assert.rejects(lists.list(undefined, { kind: 'mine' }), { statusCode: 401 });
        await assert.rejects(lists.list(undefined, { search: { $ne: 'x' } }), { statusCode: 400 });
    });
});
