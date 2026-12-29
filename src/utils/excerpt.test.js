const test = require('node:test');
const assert = require('node:assert');

const toExcerpt = require('./excerpt');

test('an excerpt is one line without Markdown and code', () => {
    assert.strictEqual(toExcerpt('## Idea\n\nUse **two** `pointers`, as in [this](https://x.y).\n\n```\nint a;\n```\n- one\n- two'), 'Idea Use two pointers, as in this. one two');
    assert.strictEqual(toExcerpt('Look\n```\nnever closed'), 'Look');
    assert.strictEqual(toExcerpt('snake_case 2 - 1'), 'snake_case 2 - 1');
    const long = toExcerpt('word '.repeat(100));
    assert.ok(long.length <= 181 && long.endsWith('word…'));
});
