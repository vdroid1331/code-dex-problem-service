const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

const { MAX_LIST_PROBLEMS } = require('codedex-shared/contracts');
const mongoose = require('mongoose');

const { Problem, ProblemList } = require('../../src/models');
const { readLearnFiles } = require('../../src/utils/learnFiles');
const { makePlans, parseCsv } = require('./makeRecent');
const { parsePlan, readPlans, seedPlans } = require('./seedPlans');

test('All plans can be read, and have no problem twice', () => {
    const plans = readPlans();
    assert.ok(plans.length >= 15);
    assert.strictEqual(new Set(plans.map(({ title }) => title)).size, plans.length);
    for(const { title, description, items } of plans) {
        assert.ok(title.length <= 100 && description.length > 0 && description.length <= 1000, title);
        assert.ok(items.length > 0 && items.length <= MAX_LIST_PROBLEMS, title);
        assert.strictEqual(new Set(items.map(({ slug }) => slug)).size, items.length, title);
        for(const { slug, section } of items) assert.ok(/^[a-z0-9-]+$/.test(slug) && section.length <= 100, `${title}: ${slug}`);
    }
});

test('Plans of loops have problems for each round, and the mixed ones for each day', () => {
    const plans = new Map(readPlans().map(plan => [plan.title, plan]));
    const sectionsOf = title => [...new Set(plans.get(title).items.map(({ section }) => section))];
    for(const { title, rounds } of readLearnFiles().loops) assert.deepStrictEqual(sectionsOf(`All Rounds: ${title}`), rounds.map(round => round.title), title);
    assert.strictEqual(sectionsOf('All Rounds in 30 Days').length, 30);
    const perDay = Object.values(Object.groupBy(plans.get('All Rounds in 30 Days').items, ({ section }) => section)).map(items => items.length);
    assert.ok(Math.min(...perDay) >= 5, 'a day is too empty');
    assert.strictEqual(sectionsOf('Placement Season').length, 8);
});

test('Recent plans take each problem once, from the shortest period, and compare topics', t => {
    assert.deepStrictEqual(parseCsv('A,B\n"x, ""y""",2\n,3\n'), [{ A: 'x, "y"', B: '2' }, { A: '', B: '3' }]);

    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'codedex-recent-'));
    t.after(() => fs.rmSync(root, { recursive: true }));
    const write = (company, file, problems) => {
        fs.mkdirSync(path.join(root, company), { recursive: true });
        fs.writeFileSync(path.join(root, company, file), ['Difficulty,Title,Frequency,Acceptance Rate,Link,Topics',
            ...problems.map(([slug, frequency, topics]) => `EASY,"A, b",${frequency},0.5,https://leetcode.com/problems/${slug},"${topics}"`)].join('\n'));
    };
    const range = (from, to, topics) => Array.from({ length: to - from }, (_, i) => [`p-${from + i}`, 50 - i, topics]);
    write('tcs', '1. Thirty Days.csv', [['p-1', 10, 'Array'], ['p-0', 90, 'Array']]);
    write('tcs', '2. Three Months.csv', range(0, 4, 'Array'));
    write('tcs', '3. Six Months.csv', [...range(0, 15, 'Array, Graph Theory'), ...range(15, 30, 'Array')]);
    write('tcs', '5. All.csv', [...range(0, 30, 'Array'), ...range(30, 60, 'String')]);
    write('Small', '3. Six Months.csv', range(0, 9, 'Array'));

    const [many, tcs, ...others] = makePlans(root, '2026-12-20');
    assert.deepStrictEqual([many.title, many.items, others], ['Asked at Many Companies', [], []]);
    assert.strictEqual(tcs.title, 'Asked at TCS');
    assert.match(tcs.description, /^All 30 problems .* from TCS .* December 20, 2026\./);
    assert.deepStrictEqual(tcs.items.slice(0, 5).map(({ slug, section }) => [slug, section]), [
        ['p-0', 'Last 30 days'], ['p-1', 'Last 30 days'], ['p-2', 'Last 3 months'], ['p-3', 'Last 3 months'], ['p-15', 'Last 6 months']]);
    assert.deepStrictEqual(tcs.recent, { company: 'TCS', asOf: '2026-12-20', reported: 30, patterns: [{ topic: 'Array', share: 100, before: 0 }, { topic: 'Graph', share: 50, before: 0 }] });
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

    const recent = { company: 'Acme', asOf: '2026-12-20', reported: 2, patterns: [{ topic: 'Array', share: 50, before: 40 }] };
    const saved = async () => (await ProblemList.findOne({ title: 'Asked at Acme' }).lean()).recent;
    await seedPlans([{ ...plan, title: 'Asked at Acme', recent }]);
    assert.deepStrictEqual(await saved(), recent);
    await seedPlans([{ ...plan, title: 'Asked at Acme', recent: { ...recent, asOf: '2027-01-20' } }]);
    assert.strictEqual((await saved()).asOf, '2027-01-20');
    await ProblemList.deleteOne({ title: 'Asked at Acme' });
    assert.strictEqual(await ProblemList.countDocuments(), 1);
});
