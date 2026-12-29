const test = require('node:test');
const assert = require('node:assert');

const { similarTo } = require('./similarity');

const problem = (id, tags, vector, model = 'm') => ({ id, tags: new Set(tags), ...(vector && { vector, model }) });

test('finds texts that are closer than most, and prefers the same tags', () => {
    const problems = [
        problem('own', ['Array'], [1, 0]), problem('close', [], [0.99, 0.141]), problem('tagged', ['Array'], [0.98, 0.199]),
        problem('far', ['Array'], [0, 1]), problem('farther', [], [-1, 0]), problem('away', [], [0, -1]), problem('new', ['Array']), problem('other', ['Array'], [1, 0], 'old')
    ];
    // Vectors of another model say nothing, and neither does a problem without one
    assert.deepStrictEqual(similarTo('own', problems, 5), ['tagged', 'close']);
    assert.deepStrictEqual(similarTo('own', problems, 1), ['tagged']);
});

test('without vectors, those with the same tags are similar', () => {
    const problems = [problem('own', ['Array', 'Heap']), problem('half', ['Array']), problem('both', ['Heap', 'Array']), problem('none', ['Graph']), problem('untagged', [])];
    assert.deepStrictEqual(similarTo('own', problems, 5), ['both', 'half']);
    assert.deepStrictEqual(similarTo('untagged', problems, 5), []);
    assert.deepStrictEqual(similarTo('gone', problems, 5), []);
    // The first vector has nothing to be compared with
    assert.deepStrictEqual(similarTo('own', [{ ...problems[0], vector: [1, 0], model: 'm' }, ...problems.slice(1)], 5), ['both', 'half']);
});
