// Needs a MongoDB that may be emptied: see README.md
const test = require('node:test');
const assert = require('node:assert');

const { contestProblemInfoSchema, DEFAULT_SETTINGS, METHOD_LANGUAGES, problemSourceSchema, validationDataSchema } = require('codedex-shared/contracts');
const mongoose = require('mongoose');

const { generateCode } = require('../drivers');
const { Problem, ProblemVersion, TestSet } = require('../models');
const { ProblemRepository, ProblemVersionRepository } = require('../repositories');
const AdminProblemService = require('./adminProblem.service');
const ProblemService = require('./problem.service');

const url = process.env.TEST_DB_URL;

const SETTER = { id: 'setter', permissions: ['problem:create', 'problem:update:own'] };
const ADMIN = { id: 'admin', permissions: [...SETTER.permissions, 'problem:update:any', 'problem:publish', 'problem:archive'] };
const TEST = { input: '1', output: '2', isSample: true };

test('the admin panel for problems', { skip: !url && 'set TEST_DB_URL' }, async t => {
    let jobs, entries, languages, auditFails;
    const service = new AdminProblemService({
        problemRepository: new ProblemRepository(),
        versionRepository: new ProblemVersionRepository(),
        audit: async entry => {
            if(auditFails) throw new Error('no audit log');
            entries.push(entry);
        },
        addValidationJobs: async added => void jobs.push(...added),
        readSettings: async () => ({ ...DEFAULT_SETTINGS, languages })
    });
    const publicService = new ProblemService(new ProblemRepository());

    t.before(() => mongoose.connect(url));
    t.beforeEach(async () => {
        await mongoose.connection.dropDatabase();
        await Promise.all([Problem, ProblemVersion, TestSet].map(model => model.init().then(() => model.syncIndexes())));
        [jobs, entries, languages, auditFails] = [[], [], ['CPP', 'PYTHON'], false];
    });
    t.after(async () => {
        await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
    });

    const python = { language: 'PYTHON', startSnippet: 'import sys', userSnippet: 'pass', endSnippet: 'print(solve())' };
    /** A draft with everything it needs, except that nobody checked it. */
    async function prepare(user = SETTER, title = 'Two Things') {
        const { id, content } = await service.create(user, { title });
        const saved = await service.save(user, id, { baseVersion: 1, content: { ...content, codeStubs: [python], solutions: [{ language: 'PYTHON', code: 'solve = int' }] } });
        return service.addTest(user, id, { baseVersion: saved.version, test: TEST });
    }
    async function finish(problem, verdict = 'AC', extra = {}) {
        const job = jobs.pop();
        await service.saveValidationResult(problem.id, job.version, { ...job, verdict, passed: 1, total: 1, timeMs: 5, message: '', ...extra });
        return service.get(ADMIN, problem.id);
    }
    const versionOf = ({ version }) => ({ baseVersion: version });

    await t.test('signatures are saved, and found in the code of older problems', async () => {
        const signature = { name: 'twoSum', params: [{ name: 'nums', type: 'int[]' }, { name: 'target', type: 'int' }], returns: 'int[]', sortAnswer: true };
        const codeStubs = generateCode(signature);
        assert.deepStrictEqual(codeStubs.map(({ language }) => language), METHOD_LANGUAGES);
        const { id, content } = await service.create(SETTER, { title: 'Signed' });

        let problem = await service.save(SETTER, id, { baseVersion: 1, content: { ...content, codeStubs } });
        assert.deepStrictEqual([problem.version, problem.content.signature], [2, signature]);
        problem = await service.save(SETTER, id, { baseVersion: 2, content: problem.content });
        assert.strictEqual(problem.version, 2); // nothing was changed

        problem = await service.save(SETTER, id, { baseVersion: 2, content: { ...problem.content, signature: { ...signature, name: 'other' } } });
        assert.deepStrictEqual([problem.version, problem.content.signature.name], [3, 'other']);
        assert.strictEqual((await prepare()).content.signature, undefined); // its code was written by hand
    });

    await t.test('a problem gets its number when it is published, also an older one', async () => {
        const versionRepository = new ProblemVersionRepository();
        const add = fields => Problem.create({ title: 'Old', description: 'Old', ...fields });
        const [lower, sample, old] = [await add({ number: 4150 }), await add({}), await add({ authorId: SETTER.id, publishedVersion: 1, status: 'published' })];
        const drafts = await Promise.all(['One', 'Two', 'Three'].map(title => service.create(SETTER, { title })));
        assert.deepStrictEqual(await Problem.distinct('number'), [4150]);
        await Promise.all(drafts.map(({ id }) => versionRepository.publishProblem(id, { status: 'published', publishedVersion: 1 })));
        await versionRepository.publishProblem(drafts[0].id, { publishedVersion: 2 }); // keeps its number
        await versionRepository.addMissingNumbers();
        await versionRepository.addMissingNumbers();

        const numbers = await Problem.distinct('number');
        assert.deepStrictEqual(numbers, [4150, 20001, 20002, 20003, 20004]);
        assert.strictEqual((await Problem.findById(old.id)).number, 20004);
        assert.deepStrictEqual([(await Problem.findById(lower.id)).number, (await Problem.findById(sample.id)).number], [4150, undefined]); // `npm run seed` has its number
    });

    await t.test('from a draft to a published problem, with everything recorded', async () => {
        let problem = await prepare();
        assert.deepStrictEqual(problem.missing, ['Check the reference solutions: Python not accepted yet']);
        await assert.rejects(publicService.getProblem('two-things'), { statusCode: 404 });
        await assert.rejects(service.changeStatus(ADMIN, problem.id, { ...versionOf(problem), status: 'published' }), { statusCode: 409 });

        await service.check(SETTER, problem.id, versionOf(problem));
        assert.deepStrictEqual(jobs.map(({ language, version, kind }) => [language, version, kind]), [['PYTHON', 3, 'check']]);
        const data = validationDataSchema.parse(await service.getValidationData(problem.id, 3, 'PYTHON'));
        assert.deepStrictEqual([data.code, data.testCases], ['import sys\n\nsolve = int\n\nprint(solve())', [TEST]]);
        problem = await finish(problem);
        assert.deepStrictEqual(problem.missing, []);

        problem = await service.changeStatus(SETTER, problem.id, { ...versionOf(problem), status: 'review' });
        await assert.rejects(service.changeStatus(SETTER, problem.id, { ...versionOf(problem), status: 'published' }), { statusCode: 403 });
        problem = await service.changeStatus(ADMIN, problem.id, { ...versionOf(problem), status: 'published' });
        assert.strictEqual(problem.publishedVersion, 3);
        const published = await publicService.getProblem('two-things');
        assert.deepStrictEqual([published.title, published.testCases.length], ['Two Things', 1]);

        assert.deepStrictEqual(entries.map(({ actorId, action }) => `${actorId} ${action}`),
            ['setter problem.create', 'setter problem.save', 'setter problem.add-test', 'setter problem.request-review', 'admin problem.publish']);
        assert.ok(entries.every(({ target }) => target === `problem:${problem.id}`));
    });

    await t.test('a reserved problem is only there for contests, until it is published', async () => {
        const reserve = async problem => {
            await service.check(ADMIN, problem.id, versionOf(problem));
            const checked = await finish(problem);
            return service.changeStatus(ADMIN, problem.id, { ...versionOf(checked), status: 'reserved' });
        };
        const problem = await reserve(await prepare(SETTER));
        await assert.rejects(service.changeStatus(SETTER, problem.id, { ...versionOf(problem), status: 'reserved' }), { statusCode: 403 });
        await assert.rejects(publicService.getProblem('two-things'), { statusCode: 404 });
        assert.strictEqual((await publicService.getProblems({ ids: problem.id })).pagination.total, 0);
        assert.strictEqual((await publicService.getProblemForSubmission(problem.id)).isReserved, true);
        const { info, problem: shown } = await publicService.getContestProblem(problem.id);
        assert.deepStrictEqual(contestProblemInfoSchema.parse(info), { title: 'Two Things', slug: 'two-things', difficulty: 'easy', authorId: 'setter', isReserved: true });
        assert.ok(shown.description && !('editorial' in shown) && !('tags' in shown) && !('solutions' in shown));

        // Back to a draft, nothing of it was ever public
        const draft = await service.changeStatus(ADMIN, problem.id, { ...versionOf(problem), status: 'draft' });
        assert.strictEqual(draft.publishedVersion, undefined);
        await assert.rejects(publicService.getContestProblem(problem.id), { statusCode: 404 });
        await service.changeStatus(ADMIN, problem.id, { ...versionOf(problem), status: 'archived' });
        await assert.rejects(publicService.getProblem('two-things'), { statusCode: 404 });

        const [other, third] = [await reserve(await prepare(ADMIN, 'Other')), await reserve(await prepare(ADMIN, 'Third'))];
        // With a number from before, like those that were reserved by an older version
        const fourth = await reserve(await prepare(ADMIN, 'Fourth'));
        await Problem.updateOne({ _id: fourth.id }, { number: 20001 });
        const numberOf = async ({ id }) => (await Problem.findById(id)).number;
        assert.deepStrictEqual([await numberOf(other), await numberOf(third)], [undefined, undefined]);
        // In the order of the contest. Again after a crash, nothing changes
        for(const ids of [[third.id, other.id, problem.id, fourth.id], [other.id, third.id, problem.id, fourth.id]]) {
            await publicService.publishReserved(ids);
            assert.deepStrictEqual([await numberOf(third), await numberOf(other), await numberOf(problem), await numberOf(fourth)], [20002, 20003, undefined, 20001]);
        }
        assert.strictEqual((await publicService.getProblem('other')).title, 'Other');
        await assert.rejects(publicService.getProblem('two-things'), { statusCode: 404 });
        await assert.rejects(service.changeStatus(ADMIN, other.id, { ...versionOf(other), status: 'reserved' }), { statusCode: 409 });
    });

    await t.test('changes to a published problem stay hidden until they are published', async () => {
        let problem = await prepare(ADMIN);
        await service.check(ADMIN, problem.id, versionOf(problem));
        problem = await finish(problem);
        problem = await service.changeStatus(ADMIN, problem.id, { ...versionOf(problem), status: 'published' });

        problem = await service.save(ADMIN, problem.id, { ...versionOf(problem), content: { ...problem.content, title: 'New title' } });
        assert.strictEqual((await publicService.getProblem('two-things')).title, 'Two Things');
        assert.deepStrictEqual(problem.missing, [], 'the judge has nothing new to check');
        assert.strictEqual((await service.list(ADMIN, { status: 'changed' })).problems[0].hasChanges, true);

        const changed = await service.addTest(ADMIN, problem.id, { ...versionOf(problem), test: { ...TEST, input: '5' } });
        assert.strictEqual(changed.missing.length, 1, 'new tests have to be checked');
        assert.strictEqual((await publicService.getJudgingData(problem.id)).testCases.length, 1);

        const restored = await service.restore(ADMIN, problem.id, { ...versionOf(changed), version: 3 });
        assert.deepStrictEqual([restored.version, restored.content.title, restored.tests.count], [6, 'Two Things', 1]);
        assert.deepStrictEqual((await service.listVersions(ADMIN, problem.id, { limit: '2', page: '2' })).versions.map(({ version }) => version), [4, 3]);

        await service.changeStatus(ADMIN, problem.id, { ...versionOf(restored), status: 'archived' });
        assert.strictEqual((await publicService.getProblems({})).pagination.total, 0);
        assert.strictEqual((await publicService.getProblems({ ids: problem.id })).pagination.total, 1);
        assert.strictEqual((await publicService.getProblem('two-things')).isArchived, true);
    });

    await t.test('a failed solution blocks publishing, a language that is turned off does not', async () => {
        const problem = await prepare(ADMIN);
        await service.check(ADMIN, problem.id, versionOf(problem));
        assert.strictEqual((await finish(problem, 'WA')).missing.length, 1);
        languages = ['CPP'];
        assert.deepStrictEqual((await service.get(ADMIN, problem.id)).missing, ['Add the code for at least one language that is turned on']);
        await assert.rejects(service.check(ADMIN, problem.id, versionOf(problem)), { statusCode: 400 });
    });

    await t.test('expected outputs come from a solution, unless the problem has changed', async () => {
        const problem = await prepare();
        await service.generateOutputs(SETTER, problem.id, { ...versionOf(problem), language: 'PYTHON' });
        const job = jobs[0];
        const generated = await finish(problem, 'AC', { outputs: ['42'] });
        assert.deepStrictEqual([generated.version, (await service.getTest(SETTER, problem.id, 0)).output], [4, '42']);
        jobs.push(job);
        assert.strictEqual((await finish(problem, 'AC', { outputs: ['43'] })).version, 4, 'the same result again');

        await service.generateOutputs(SETTER, problem.id, { ...versionOf(generated), language: 'PYTHON' });
        await service.save(SETTER, problem.id, { ...versionOf(generated), content: { ...generated.content, title: 'Other' } });
        await finish(problem, 'AC', { outputs: ['44'] });
        assert.strictEqual((await service.getTest(SETTER, problem.id, 0)).output, '42');
        assert.strictEqual((await ProblemVersion.findOne({ problemId: problem.id, number: 4 })).validation.results[0].verdict, 'IE');
    });

    await t.test('new tests come from generators and a solution, and say what went wrong', async () => {
        const problem = await prepare();
        const generators = ['Same', 'Large', 'Broken'].map(purpose => ({ purpose, code: 'print(1)', isSample: false }));
        const request = { ...versionOf(problem), language: 'PYTHON', generators };
        await assert.rejects(service.generateTests(SETTER, problem.id, { ...request, language: 'CPP' }), { statusCode: 400 });
        assert.strictEqual((await service.generateTests(SETTER, problem.id, request)).validation.generators, undefined);
        assert.deepStrictEqual(entries.at(-1).after.tests, ['Same', 'Large', 'Broken']);

        const data = validationDataSchema.parse(await service.getValidationData(problem.id, problem.version, 'PYTHON'));
        assert.deepStrictEqual([data.generator.count, data.testCases], [3, []]);
        const [job] = jobs;
        const tests = [{ input: '1\n', output: 'x' }, { input: '9', output: '18' }, { error: 'ValueError: no' }];
        const { version, validation, missing } = await finish(problem, 'AC', { tests });
        const [{ verdict, passed, total, message }] = validation.results;
        assert.deepStrictEqual([version, verdict, passed, total], [4, 'AC', 1, 3]);
        assert.strictEqual(message, 'Same: There is already a test with this input\n\nBroken: ValueError: no');
        assert.deepStrictEqual(await service.getTest(SETTER, problem.id, 1), { input: '9', output: '18', isSample: false });
        assert.strictEqual(missing.length, 1, 'the solutions still have to be checked');
        jobs.push(job);
        assert.strictEqual((await finish(problem, 'AC', { tests })).version, 4, 'the same result again');

        await service.generateTests(SETTER, problem.id, { ...request, baseVersion: 4 });
        const failed = await finish(problem, 'RE', { tests: [{ error: 'a' }, { error: 'b' }, { error: 'c' }] });
        assert.deepStrictEqual([failed.version, failed.validation.results[0].verdict], [4, 'RE']);

        await service.generateTests(SETTER, problem.id, { ...request, baseVersion: 4 });
        await service.save(SETTER, problem.id, { baseVersion: 4, content: { ...failed.content, title: 'Other' } });
        const changed = await finish(problem, 'AC', { tests: [{ input: '5', output: '5' }] });
        assert.deepStrictEqual([changed.version, changed.tests.count], [5, 2]);
    });

    await t.test('a draft is a problem like any other: a secret, and not ready', async () => {
        const signature = { name: 'half', params: [{ name: 'n', type: 'int' }], returns: 'double', sortAnswer: false };
        const draft = { difficulty: 'medium', tags: ['Math'], description: 'Halve it.', editorial: 'Divide.', signature, solution: 'class Solution: half = lambda self, n: n / 2' };
        const problem = await service.create(SETTER, { title: 'Half', draft });
        assert.deepStrictEqual([problem.status, problem.content.checker.type, problem.content.codeStubs.map(({ language }) => language)], ['draft', 'float', ['PYTHON']]);
        assert.deepStrictEqual(problem.missing, ['Add tests']);
        await assert.rejects(publicService.getProblem('half'), { statusCode: 404 });
        const source = problemSourceSchema.parse(await service.getSource(problem.id));
        assert.deepStrictEqual([source.authorId, source.signature, source.solution.language, source.testCases], ['setter', signature, 'PYTHON', []]);
    });

    await t.test('two people cannot overwrite each other', async () => {
        const { id, content } = await service.create(ADMIN, { title: 'A' });
        const save = title => service.save(ADMIN, id, { baseVersion: 1, content: { ...content, title } });
        const results = await Promise.allSettled([save('B'), save('C')]);
        assert.deepStrictEqual(results.map(({ status }) => status).sort(), ['fulfilled', 'rejected']);
        assert.strictEqual(results.find(({ reason }) => reason).reason.statusCode, 409);
        assert.strictEqual((await service.get(ADMIN, id)).version, 2);
    });

    await t.test('setters only see and change their own problems', async () => {
        const { id } = await service.create(ADMIN, { title: 'A' });
        const other = await service.create(SETTER, { title: 'A' });
        assert.strictEqual(other.content.slug, 'a-2');
        assert.deepStrictEqual((await service.list(SETTER, {})).problems.map(problem => problem.id), [other.id]);
        assert.strictEqual((await service.list(ADMIN, {})).pagination.total, 2);
        for(const attempt of [() => service.get(SETTER, id), () => service.listTests(SETTER, id, {}), () => service.getVersion(SETTER, id, 1), () => service.list({ id: 'x', permissions: [] }, {})]) {
            await assert.rejects(attempt, { statusCode: 403 });
        }
        await assert.rejects(service.create({ id: 'x', permissions: [] }, { title: 'A' }), { statusCode: 403 });
        await assert.rejects(service.save(SETTER, other.id, { baseVersion: 1, content: { ...other.content, slug: 'a' } }), { statusCode: 400 });
    });

    await t.test('tests can be moved, replaced and deleted', async () => {
        let problem = await service.create(ADMIN, { title: 'A' });
        const tests = ['a', 'b', 'c'].map(input => ({ input, output: '', isSample: false }));
        problem = await service.importTests(ADMIN, problem.id, { ...versionOf(problem), tests, replace: true });
        problem = await service.moveTest(ADMIN, problem.id, 2, { ...versionOf(problem), to: 0 });
        problem = await service.deleteTest(ADMIN, problem.id, 1, versionOf(problem));
        problem = await service.changeTest(ADMIN, problem.id, 1, { ...versionOf(problem), test: { ...TEST, input: 'x'.repeat(1000) } });
        const list = await service.listTests(ADMIN, problem.id, { limit: '1', page: '2' });
        assert.deepStrictEqual([list.pagination.total, list.tests[0].index, list.tests[0].inputLength, list.tests[0].input.length], [2, 1, 1000, 301]);
        await assert.rejects(service.deleteTest(ADMIN, problem.id, 9, versionOf(problem)), { statusCode: 400 });
        const huge = { ...TEST, input: 'x'.repeat(11 * 1024 * 1024) };
        await assert.rejects(service.addTest(ADMIN, problem.id, { ...versionOf(problem), test: huge }), { statusCode: 400 });
    });

    await t.test('a problem from a script can be edited, and nothing happens without the audit log', async () => {
        const { _id } = await Problem.create({ title: 'Old', description: 'text', status: 'published', testCases: [TEST] });
        const problem = await service.get(ADMIN, _id);
        assert.deepStrictEqual([problem.version, problem.publishedVersion, problem.content.slug, problem.tests.count], [1, 1, 'old', 1]);
        auditFails = true;
        await assert.rejects(service.save(ADMIN, _id, { baseVersion: 1, content: { ...problem.content, title: 'New' } }));
        assert.strictEqual((await service.get(ADMIN, _id)).version, 1);
        await assert.rejects(service.changeStatus(ADMIN, _id, { baseVersion: 1, status: 'archived' }));
        assert.strictEqual((await Problem.findById(_id)).status, 'published');
    });
});
