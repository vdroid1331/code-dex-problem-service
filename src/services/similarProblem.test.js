// Needs a MongoDB that may be emptied: see README.md
const test = require('node:test');
const assert = require('node:assert');

const { textsToEmbedSchema } = require('codedex-shared/contracts');
const mongoose = require('mongoose');

const { Embedding, Problem } = require('../models');
const { EmbeddingRepository, ProblemRepository } = require('../repositories');
const ProblemService = require('./problem.service');
const SimilarProblemService = require('./similarProblem.service');

const url = process.env.TEST_DB_URL;

test('similar problems', { skip: !url && 'set TEST_DB_URL' }, async t => {
    let ids;
    const problemService = new ProblemService(new ProblemRepository(), async () => ({ solved: [ids.Three], attempted: [] }));
    const service = new SimilarProblemService({ embeddingRepository: new EmbeddingRepository(), problemService, rememberMs: -1 });
    const titles = async (title, user) => (await service.getSimilar(ids[title], user)).map(({ title }) => title);
    const VECTORS = { One: [1, 0], Two: [0.6, 0.8], Three: [0.96, 0.28], Four: [0, 1], Five: [-1, 0] };
    /** What the AI service does */
    const embed = async (model = 'm') => {
        const missing = textsToEmbedSchema.parse(await service.getMissing(model));
        if(missing.length > 0) await service.save({ model, items: missing.map(({ problemId, hash, text }) => ({ problemId, hash, vector: VECTORS[text.split('\n')[0]] ?? [0, 1] })) });
        return missing.map(({ text }) => text.split('\n')[0]).sort();
    };

    t.before(() => mongoose.connect(url, { dbName: 'codedex_similar_test' }));
    t.beforeEach(async () => {
        await mongoose.connection.dropDatabase();
        const problem = (title, status, tags) => ({ title, slug: title.toLowerCase(), description: `About ![image](/images/a.png) [${title}](https://example.com)`, difficulty: 'easy', status, tags, testCases: [], codeStubs: [] });
        const added = await Problem.create([
            problem('One', 'published', ['Array']), problem('Two', 'published', ['Array']), problem('Three', 'published', []), problem('Four', 'published', []), problem('Five', 'published', []),
            problem('Draft', 'draft', ['Array']), problem('Reserved', 'reserved', ['Array'])
        ]);
        ids = Object.fromEntries(added.map(({ id, title }) => [title, id]));
    });
    t.after(async () => {
        await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
    });

    await t.test('first by tags, then by text, with the progress of the user', async () => {
        assert.deepStrictEqual(await titles('One'), ['Two']);
        assert.deepStrictEqual(await embed(), ['Five', 'Four', 'One', 'Three', 'Two']);
        assert.deepStrictEqual(await titles('One'), ['Three']);
        const [three] = await service.getSimilar('one', { id: 'ann' });
        assert.strictEqual(three.progress, 'solved');
        assert.deepStrictEqual(Object.keys(three).sort(), ['_id', 'difficulty', 'progress', 'slug', 'title']);
    });

    await t.test('secret problems are never sent, shown or asked about', async () => {
        await embed();
        assert.strictEqual(await Embedding.countDocuments(), 5);
        await assert.rejects(service.getSimilar(ids.Draft), { statusCode: 404 });
        await assert.rejects(service.getSimilar(ids.Reserved), { statusCode: 404 });
        // The text has no addresses, which say nothing about a problem
        await Embedding.deleteMany();
        assert.ok(!/images|example\.com/.test(JSON.stringify(await service.getMissing('m'))));
    });

    await t.test('only a new text or model needs a new vector', async () => {
        await embed();
        assert.deepStrictEqual(await embed(), []);
        await Problem.updateOne({ _id: ids.One }, { tags: ['Heap'] });
        assert.deepStrictEqual(await embed(), []);
        await Problem.updateOne({ _id: ids.One }, { description: 'New' });
        assert.deepStrictEqual(await embed(), ['One']);
        assert.strictEqual((await embed('other')).length, 5);
        assert.deepStrictEqual(await embed('other'), []);
    });

    await t.test('a vector of an old text is not saved', async () => {
        const [first] = await service.getMissing('m');
        await Problem.updateOne({ _id: first.problemId }, { description: 'New' });
        await service.save({ model: 'm', items: [{ problemId: first.problemId, hash: first.hash, vector: [1, 0] }] });
        assert.strictEqual(await Embedding.countDocuments(), 0);
    });

    await t.test('new vectors count at once, and an archived problem is gone at once', async () => {
        const remembering = new SimilarProblemService({ embeddingRepository: new EmbeddingRepository(), problemService });
        assert.deepStrictEqual((await remembering.getSimilar(ids.One)).map(({ title }) => title), ['Two']);
        const missing = await remembering.getMissing('m');
        await remembering.save({ model: 'm', items: missing.map(({ problemId, hash, text }) => ({ problemId, hash, vector: VECTORS[text.split('\n')[0]] })) });
        assert.deepStrictEqual((await remembering.getSimilar(ids.One)).map(({ title }) => title), ['Three']);
        await Problem.updateOne({ _id: ids.Three }, { status: 'archived', publishedVersion: 1 });
        assert.deepStrictEqual(await remembering.getSimilar(ids.One), []);
    });
});
