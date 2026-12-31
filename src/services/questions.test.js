// Needs a MongoDB that may be emptied: see README.md
const test = require('node:test');
const assert = require('node:assert');

const { answerSchema, checkedAnswersSchema, DEFAULT_SETTINGS, importQuestionsSchema, pickedQuestionsSchema, toDay } = require('codedex-shared/contracts');
const mongoose = require('mongoose');

const { generate } = require('../generators');
const { Problem, ProblemVersion, TestSet } = require('../models');
const { DailyProblemRepository, ProblemListRepository, ProblemRepository, ProblemVersionRepository } = require('../repositories');
const { AdminProblemService, ProblemListService, ProblemService, QuestionService } = require('.');

const url = process.env.TEST_DB_URL;
const SETTER = { id: 'setter', permissions: ['problem:create', 'problem:update:own'] };
const ADMIN = { id: 'admin', permissions: [...SETTER.permissions, 'problem:update:any', 'problem:publish', 'problem:archive'] };

const CHOICE = { title: 'Pick One', difficulty: 'easy', tags: ['Basics'], description: 'Which?', editorial: 'It says so', question: { type: 'options', options: [{ text: 'right', isRight: true }, { text: 'wrong' }] } };
const NUMBER = { title: 'How Many', difficulty: 'hard', tags: [], description: 'Count', editorial: 'Seven', question: { type: 'number', answer: 7 } };
const WRITTEN = { title: 'Explain', difficulty: 'easy', tags: ['Basics'], description: 'Why?', editorial: 'A model', question: { type: 'written', checklist: ['Says why'] } };

test('questions without code', { skip: !url && 'set TEST_DB_URL' }, async t => {
    let entries, progress;
    const problemRepository = new ProblemRepository();
    const admin = new AdminProblemService({
        problemRepository, versionRepository: new ProblemVersionRepository(), audit: async entry => void entries.push(entry),
        addValidationJobs: async () => {}, readSettings: async () => DEFAULT_SETTINGS
    });
    const problems = new ProblemService(problemRepository, async () => progress);
    const lists = new ProblemListService({ listRepository: new ProblemListRepository(), problemService: problems, audit: async () => {} });
    const service = new QuestionService({ problemRepository, listService: lists });
    const add = (questions, isPublished = true) => admin.importQuestions(ADMIN, importQuestionsSchema.parse({ questions, isPublished }));
    const idOf = async title => (await Problem.findOne({ title })).id;

    t.before(() => mongoose.connect(url, { dbName: 'codedex_questions_test' }));
    t.beforeEach(async () => {
        await mongoose.connection.dropDatabase();
        await Promise.all([Problem, ProblemVersion, TestSet].map(model => model.init().then(() => model.syncIndexes())));
        entries = [];
        progress = { solved: [], attempted: [], done: [] };
    });
    t.after(async () => {
        await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
    });

    await t.test('written in the panel, published, and shown without the key', async () => {
        const created = await admin.create(SETTER, { title: 'Pick One', kind: 'choice' });
        assert.deepStrictEqual(created.missing, ['Write a text for every option', 'Give every option another text', 'Write an explanation']);
        const { question, editorial, description } = importQuestionsSchema.parse({ questions: [CHOICE] }).questions[0];
        const saved = await admin.save(SETTER, created.id, { baseVersion: 1, content: { ...created.content, question, editorial, description } });
        assert.deepStrictEqual(saved.missing, []);
        await assert.rejects(problems.getProblem(created.id), { statusCode: 404 });
        await assert.rejects(admin.changeStatus(ADMIN, created.id, { baseVersion: 2, status: 'reserved' }), { statusCode: 409 });
        await admin.changeStatus(ADMIN, created.id, { baseVersion: 2, status: 'published' });

        const shown = await problems.getProblem('pick-one', { id: 'ann' });
        assert.deepStrictEqual([shown.kind, shown.question.options.map(({ text }) => text).sort()], ['choice', ['right', 'wrong']]);
        assert.doesNotMatch(JSON.stringify(shown), /isRight|It says so/);
        // A later draft changes nothing for users
        await admin.save(SETTER, created.id, { baseVersion: 2, content: { ...saved.content, question: NUMBER.question } });
        assert.strictEqual((await problems.getProblem(created.id)).question.type, 'options');
        const old = await admin.getVersion(SETTER, created.id, 2);
        assert.strictEqual(old.content.question.type, 'options');
    });

    await t.test('the kind stays, and nothing about code can be done', async () => {
        await add([CHOICE]);
        const id = await idOf('Pick One');
        const { content, version } = await admin.get(ADMIN, id);
        await assert.rejects(admin.save(ADMIN, id, { baseVersion: version, content: { ...content, kind: 'written', question: WRITTEN.question } }), { statusCode: 400 });
        await assert.rejects(admin.addTest(ADMIN, id, { baseVersion: version, test: { input: '', output: '', isSample: true } }), { statusCode: 400 });
        await assert.rejects(admin.getSource(id), { statusCode: 400 });
        await assert.rejects(problems.getContestProblem(id), { statusCode: 404 });
        assert.strictEqual((await problems.getProblemForSubmission(id)).kind, 'choice');
        assert.strictEqual(await new DailyProblemRepository().findNext(), undefined);
        assert.deepStrictEqual(await problems.pick({ kind: 'coding', count: 1, solved: [], exclude: [] }), []);
    });

    await t.test('a file is imported once, and what is incomplete stays a draft', async () => {
        const result = await add([CHOICE, NUMBER, WRITTEN, { ...NUMBER, title: 'No Answer', question: { type: 'number' } }]);
        assert.deepStrictEqual([result.created, result.published, result.skipped], [4, 3, []]);
        assert.deepStrictEqual(result.incomplete.map(({ title, missing }) => [title, missing]), [['No Answer', ['Write the right number']]]);
        assert.deepStrictEqual((await add([CHOICE, NUMBER])).skipped, ['Pick One', 'How Many']);
        assert.strictEqual(entries.filter(({ action }) => action === 'problem.create').length, 4);
        await assert.rejects(admin.importQuestions(SETTER, importQuestionsSchema.parse({ questions: [CHOICE], isPublished: true })), { statusCode: 403 });

        const titles = async query => (await problems.getProblems(query)).problems.map(({ title }) => title).sort();
        assert.deepStrictEqual(await titles({ kind: 'choice' }), ['How Many', 'Pick One']);
        assert.deepStrictEqual(await titles({ kind: 'code' }), []);
        assert.deepStrictEqual([await problems.getTagCounts({ kind: 'choice' }), await problems.getTagCounts({})], [1, 2].map(count => [{ name: 'Basics', count }]));
        await assert.rejects(titles({ kind: 'other' }), { statusCode: 400 });
        assert.strictEqual((await admin.list(ADMIN, { kind: 'written' })).problems[0].kind, 'written');
    });

    await t.test('answers are checked here, and the review only comes when it is asked for', async () => {
        await add([CHOICE, NUMBER, WRITTEN]);
        const [choice, number, written] = await Promise.all([CHOICE, NUMBER, WRITTEN].map(({ title }) => idOf(title)));
        const [first, second] = await service.show({ userId: 'ann', ids: [number, choice] });
        assert.deepStrictEqual([first.title, second.title, first.review], ['How Many', 'Pick One', undefined]);
        const right = second.question.options.find(({ text }) => text === 'right').id;
        const checked = await service.check({ answers: [
            { problemId: choice, answer: { type: 'options', ids: [right] } }, { problemId: number, answer: { type: 'number', value: 8 } },
            { problemId: written, answer: answerSchema.parse({ type: 'written', text: 'So' }) }
        ] });
        assert.deepStrictEqual(checkedAnswersSchema.parse(checked).map(({ isRight }) => isRight), [true, false, undefined]);
        const [{ review }] = await service.show({ userId: 'ann', ids: [choice], hasReview: true });
        assert.deepStrictEqual(review, { explanation: 'It says so', rightIds: [right] });
        const { _id: code } = await Problem.create({ title: 'Code', description: 'x', status: 'published' });
        await assert.rejects(service.show({ userId: 'ann', ids: [String(code)] }), { statusCode: 400 });
    });

    await t.test('a question with a generator has other numbers for each user and day, and is checked with these', async () => {
        const generated = { title: 'Two Dice', difficulty: 'easy', ...generate('two-dice', ''), editorial: 'The example' };
        await add([generated]);
        const id = await idOf('Two Dice');
        const [today, yesterday] = [toDay(), toDay(Date.now() - 24 * 60 * 60 * 1000)];
        const seen = await problems.getProblem('two-dice', { id: 'ann' });
        assert.strictEqual(seen.question.day, today);
        assert.doesNotMatch(JSON.stringify(seen), /isRight|tolerance|The example/);
        const show = async (userId, day) => (await service.show({ userId, ids: [id], hasReview: true, day }))[0];
        const mine = await show('ann');
        assert.deepStrictEqual([mine.description, mine.question], [seen.description, seen.question]);
        const others = await Promise.all(Array.from({ length: 8 }, (_, i) => show(`user-${i}`)));
        assert.ok(new Set(others.map(({ description, question }) => JSON.stringify([description, question]))).size > 3);

        const toAnswer = ({ review }) => review.number ? { type: 'number', value: review.number.answer } : { type: 'options', ids: review.rightIds };
        const isRight = async (userId, answer, day) => (await service.check({ userId, answers: [{ problemId: id, answer }], day }))[0].isRight;
        for(const day of [today, yesterday]) assert.strictEqual(await isRight('ann', toAnswer(await show('ann', day)), day), true);
        // Admins see the example, not numbers of their own
        assert.strictEqual((await admin.get(ADMIN, id)).content.description.trim(), generated.description.trim());
    });

    await t.test('timed tests prefer new questions, and only take those that can be marked', async () => {
        await add([CHOICE, NUMBER, WRITTEN]);
        const [choice, number, written] = await Promise.all([CHOICE, NUMBER, WRITTEN].map(({ title }) => idOf(title)));
        const pick = async options => pickedQuestionsSchema.parse(await service.pick({ userId: 'ann', count: 5, solved: [], ...options }));
        assert.deepStrictEqual((await pick()).ids.sort(), [choice, number].sort());
        assert.deepStrictEqual((await pick({ count: 1, solved: [choice] })).ids, [number]);
        assert.deepStrictEqual((await pick({ solved: [choice] })).ids, [number, choice]);
        assert.deepStrictEqual((await pick({ tag: 'Basics' })).ids, [choice]);

        const { id } = await lists.create({ id: 'ann', username: 'ann' }, { title: 'Mine', description: '', isPublic: false });
        await lists.addProblem({ id: 'ann', permissions: [] }, id, number);
        await lists.addProblem({ id: 'ann', permissions: [] }, id, written);
        assert.deepStrictEqual(await pick({ listId: id }), { ids: [number], listTitle: 'Mine' });
        await assert.rejects(pick({ userId: 'bob', listId: id }), { statusCode: 404 });

        // A plan with written answers can be finished
        progress = { solved: [number], attempted: [], done: [written] };
        const { list } = await lists.get({ id: 'ann', permissions: [] }, id, {});
        assert.deepStrictEqual([list.solved, list.problems.map(({ progress }) => progress)], [2, ['solved', 'done']]);
        assert.deepStrictEqual((await problems.getProblems({ progress: 'done' }, { id: 'ann' })).problems.map(({ title }) => title), ['Explain']);
        assert.deepStrictEqual((await problems.getProblems({ progress: 'todo' }, { id: 'ann' })).problems.map(({ title }) => title), ['Pick One']);
        // Only code counts for the profile
        assert.deepStrictEqual((await problems.getSolvedCounts('ann')).hard, { solved: 0, total: 0 });
    });
});
