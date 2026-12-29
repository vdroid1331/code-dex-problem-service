const test = require('node:test');
const assert = require('node:assert');

const { LISTED, READABLE } = require('../utils/problemState');
const ProblemService = require('./problem.service');

const PROGRESS = { solved: ['a'], attempted: ['b'] };

function createService(fetchProgress = async () => PROGRESS) {
    const filters = [];
    const service = new ProblemService({
        getProblems: async filter => {
            filters.push(filter);
            return { problems: ['a', 'b', 'c'].map(_id => ({ _id })), total: 3 };
        },
        countByDifficulty: async ids => ids ? { easy: ids.length } : { easy: 3, hard: 2 }
    }, fetchProgress);
    return { service, filters };
}

test('users see their progress, guests see none', async () => {
    const { service } = createService();
    const progress = async user => (await service.getProblems({}, user)).problems.map(problem => problem.progress);
    assert.deepStrictEqual(await progress({ id: 'u' }), ['solved', 'attempted', 'todo']);
    assert.deepStrictEqual(await progress(undefined), [undefined, undefined, undefined]);
});

test('filters by progress together with other ids', async () => {
    const { service, filters } = createService();
    const id = '0'.repeat(24);
    await service.getProblems({ progress: 'solved', ids: id }, { id: 'u' });
    await service.getProblems({ progress: 'todo' }, { id: 'u' });
    assert.deepStrictEqual(filters, [
        { $and: [READABLE, { _id: { $in: [id] }, $and: [{ _id: { $in: ['a'] } }] }] },
        { $and: [LISTED, { $nor: [{ _id: { $in: ['a', 'b'] } }] }] }
    ]);
    await assert.rejects(service.getProblems({ progress: 'todo' }), { statusCode: 401 });
});

test('the list still works while the submission service is down', async () => {
    const { service } = createService(async () => { throw Object.assign(new Error('down'), { statusCode: 503 }); });
    assert.strictEqual((await service.getProblems({}, { id: 'u' })).problems.length, 3);
    await assert.rejects(service.getProblems({ progress: 'solved' }, { id: 'u' }), { statusCode: 503 });
});

test('counts solved problems for every difficulty', async () => {
    assert.deepStrictEqual(await createService().service.getSolvedCounts('u'), {
        easy: { solved: 1, total: 3 }, medium: { solved: 0, total: 0 }, hard: { solved: 0, total: 2 }
    });
});
