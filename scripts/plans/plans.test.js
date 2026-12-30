const assert = require('node:assert');
const { test } = require('node:test');

const { MAX_LIST_PROBLEMS } = require('codedex-shared/contracts');
const mongoose = require('mongoose');

const { Problem, ProblemList } = require('../../src/models');
const { parsePlan, readPlans, seedPlans } = require('./seedPlans');

test('All plans can be read, and have no problem twice', () => {
    const plans = readPlans();
    assert.ok(plans.length >= 14);
    assert.strictEqual(new Set(plans.map(({ title }) => title)).size, plans.length);
    for(const { title, description, items } of plans) {
        assert.ok(title.length <= 100 && description.length > 0 && description.length <= 1000, title);
        assert.ok(items.length > 0 && items.length <= MAX_LIST_PROBLEMS, title);
        assert.strictEqual(new Set(items.map(({ slug }) => slug)).size, items.length, title);
        for(const { slug, section } of items) assert.ok(/^[a-z0-9-]+$/.test(slug) && section.length <= 100, `${title}: ${slug}`);
    }
});

test('Plans get the problems that are here, and later ones, but not after somebody changed them', { skip: !process.env.TEST_DB_URL }, async t => {
    await mongoose.connect(process.env.TEST_DB_URL.replace(/(\/[^/?]*)?(\?|$)/, '/codedex-plans-test$2'));
    t.after(async () => {
        await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
    });
    await mongoose.connection.dropDatabase();
    const add = (...slugs) => Problem.collection.insertMany(slugs.map(slug => ({ slug, title: slug, status: 'published' })));
    const plan = parsePlan('# Plan\nAbout it\n\n## One\na\nb\n\n## Two\nc\n');
    const read = async () => {
        const { items, missing } = await ProblemList.findOne({ title: 'Plan' }).lean();
        return [items.map(({ section }) => section), missing.map(({ slug }) => slug)];
    };

    await add('a');
    await seedPlans([plan]);
    assert.strictEqual(await ProblemList.countDocuments(), 0);
    await add('b');
    await seedPlans([plan]);
    assert.deepStrictEqual(await read(), [['One', 'One'], ['c']]);
    await add('c');
    await seedPlans([plan]);
    assert.deepStrictEqual(await read(), [['One', 'One', 'Two'], []]);
    await ProblemList.updateOne({ title: 'Plan' }, { items: [], version: 2 });
    await seedPlans([plan]);
    assert.deepStrictEqual(await read(), [[], []]);
    assert.strictEqual(await ProblemList.countDocuments(), 1);
});
