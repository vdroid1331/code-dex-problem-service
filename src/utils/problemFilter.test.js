const test = require('node:test');
const assert = require('node:assert');

const parseFilter = require('./problemFilter');
const slugify = require('./slugify');

test('combines the filters that are set', () => {
    assert.deepStrictEqual(parseFilter({}), {});
    assert.deepStrictEqual(parseFilter({ search: ' ', difficulty: '', tag: '' }), {});
    assert.deepStrictEqual(parseFilter({ search: ' two ', difficulty: 'easy', tag: 'Hash Table' }), {
        title: { $regex: 'two', $options: 'i' }, difficulty: 'easy', tags: 'Hash Table'
    });
});

test('finds problems by their number', () => {
    const title = text => ({ title: { $regex: text, $options: 'i' } });
    assert.deepStrictEqual(parseFilter({ search: '53', difficulty: 'easy' }), { $and: [{ $or: [{ number: 53 }, title('53')] }], difficulty: 'easy' });
    assert.deepStrictEqual(parseFilter({ search: '53. max' }).$and[0].$or, [{ number: 53, ...title('max') }, title('53\\. max')]);
    assert.deepStrictEqual(parseFilter({ search: '3Sum' }), title('3Sum'));
});

test('searches for special characters as they are', () => {
    const { title } = parseFilter({ search: 'Pow(x, n) .*' });
    assert.match('Pow(x, n) .*', new RegExp(title.$regex));
    assert.doesNotMatch('Pow(x, n) abc', new RegExp(title.$regex));
});

test('refuses bad filters', () => {
    for(const query of [{ difficulty: 'extreme' }, { tag: { $ne: 'x' } }, { search: ['a', 'b'] }, { search: 'a'.repeat(101) }, { progress: 'x' }, { ids: 'x' }, { ids: { $ne: 1 } }, { ids: Array(101).fill('0'.repeat(24)).join() }]) {
        assert.throws(() => parseFilter(query), { statusCode: 400 });
    }
});

test('sorts by number or title', () => {
    assert.deepStrictEqual(parseFilter.parseSort({}), { field: 'number', direction: 1 });
    assert.deepStrictEqual(parseFilter.parseSort({ sort: '-title' }), { field: 'title', direction: -1 });
    for(const sort of ['', 'difficulty', '--number', { $ne: 1 }, ['title']]) assert.throws(() => parseFilter.parseSort({ sort }), { statusCode: 400 });
});

test('makes slugs', () => {
    assert.strictEqual(slugify('Pow(x, n)'), 'pow-x-n');
    assert.strictEqual(slugify("Pascal's Triangle II"), 'pascals-triangle-ii');
    assert.strictEqual(slugify('Café'), 'cafe');
    assert.strictEqual(slugify('两数之和'), undefined);
    assert.strictEqual(slugify('Tags'), undefined); // /problems/tags is a route
});
