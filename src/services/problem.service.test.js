const test = require('node:test');
const assert = require('node:assert');

const ProblemService = require('./problem.service');

test('opens a problem by id or slug', async () => {
    const problem = { toObject: () => ({ description: '', testCases: [] }) };
    const calls = [];
    const service = new ProblemService({
        getProblem: async (id) => (calls.push(['id', id]), problem),
        getProblemBySlug: async (slug) => (calls.push(['slug', slug]), problem)
    });
    await service.getProblem('660ecfa815eb22decb3f592c');
    await service.getProblem('valid-number'); // 12 characters, like a raw ObjectId
    assert.deepStrictEqual(calls, [['id', '660ecfa815eb22decb3f592c'], ['slug', 'valid-number']]);
});
