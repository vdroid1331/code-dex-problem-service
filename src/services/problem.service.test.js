const test = require('node:test');
const assert = require('node:assert');

const ProblemService = require('./problem.service');

test('opens a problem by id or slug', async () => {
    const problem = { status: 'published', toObject: () => ({ description: '', testCases: [] }) };
    const calls = [];
    const service = new ProblemService({
        getProblem: async (id) => (calls.push(['id', id]), problem),
        getProblemBySlug: async (slug) => (calls.push(['slug', slug]), problem)
    });
    await service.getProblem('660ecfa815eb22decb3f592c');
    await service.getProblem('valid-number'); // 12 characters, like a raw ObjectId
    assert.deepStrictEqual(calls, [['id', '660ecfa815eb22decb3f592c'], ['slug', 'valid-number']]);
});

test('users never see solutions, the checker, hidden tests or unpublished problems', async () => {
    const problem = (status, publishedVersion) => {
        const data = {
            status, publishedVersion, title: 'T', description: '', companies: ['secret'], solutions: [{ code: 'secret' }], checker: { code: 'secret' }, authorId: 'secret',
            testCases: [{ input: '1', output: '2', isSample: true }, { input: 'secret', output: 'secret' }]
        };
        return { ...data, toObject: () => data };
    };
    const open = (...state) => new ProblemService({ getProblemBySlug: async () => problem(...state) }).getProblem('t');
    assert.ok(!JSON.stringify(await open('published')).includes('secret'));
    assert.strictEqual((await open('archived', 3)).isArchived, true);
    for(const state of [['draft'], ['review'], ['archived']]) await assert.rejects(open(...state), { statusCode: 404 });
});
