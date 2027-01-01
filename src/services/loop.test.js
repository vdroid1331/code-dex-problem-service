const test = require('node:test');
const assert = require('node:assert');

const { parseLoop } = require('../utils/learnFiles');
const LoopService = require('./loop.service');

const ROUND = '\n\n## HR\nminutes: 30\nproblems: 2 talk\nplan: Talks / Hard\nplan: Talks / Gone\nplan: Not here\nTalk.';
const loops = [
    parseLoop('sde-1', `# SDE 1\nrole: SDE 1\nGeneral${ROUND}`),
    parseLoop('acme-sde-1', `# Acme SDE 1\nrole: SDE 1\ncompany: Acme\nasOf: 2027-01-02\nsource: A | https://example.com\nReported${ROUND}`),
    parseLoop('weekend', `# Weekend\nMixed${ROUND}`)
];
const lists = [
    { _id: 'talks', title: 'Talks', items: [{ section: 'Easy' }, { section: 'Hard' }] },
    { _id: 'all', title: 'All Rounds: Acme SDE 1', items: [] }
];
const service = new LoopService({ loops, listRepository: { getSeeded: async titles => lists.filter(({ title }) => titles.includes(title)) } });

test('loops have pages, and filters for the role and the company', () => {
    const slugs = query => service.list(query).loops.map(({ slug }) => slug);
    assert.deepStrictEqual(service.list({ limit: '2' }).pagination, { page: 1, limit: 2, total: 3, totalPages: 2 });
    assert.deepStrictEqual(slugs({ limit: '2', page: '2' }), ['weekend']);
    assert.deepStrictEqual(slugs({ role: 'SDE 1' }), ['sde-1', 'acme-sde-1']);
    assert.deepStrictEqual(slugs({ role: 'SDE 1', company: 'Acme' }), ['acme-sde-1']);
    assert.deepStrictEqual(slugs({ company: 'none' }), ['sde-1', 'weekend']);
    assert.throws(() => service.list({ role: 'Cook' }), { statusCode: 400 });
    assert.deepStrictEqual(service.listCompanies(), ['Acme']);
});

test('a loop says where it comes from, and only names plans that are here', async () => {
    const loop = await service.get('acme-sde-1');
    assert.deepStrictEqual([loop.asOf, loop.sources.length, loop.minutes, loop.plan], ['2027-01-02', 1, 30, { id: 'all', title: 'All Rounds: Acme SDE 1' }]);
    assert.deepStrictEqual(loop.rounds[0].plans, [{ id: 'talks', title: 'Talks', section: { name: 'Hard', start: 1 } }]);
    assert.strictEqual((await service.get('sde-1')).plan, undefined);
    await assert.rejects(service.get('nothing'), { statusCode: 404 });
    assert.deepStrictEqual(Object.keys(service.getRounds('sde-1').rounds[0]).sort(), ['minutes', 'problems', 'text', 'title'], 'other services need no plans');
});
