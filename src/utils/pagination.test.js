const test = require('node:test');
const assert = require('node:assert');

const parsePagination = require('./pagination');

test('uses defaults and reads numbers', () => {
    assert.deepStrictEqual(parsePagination({}), { page: 1, limit: 20 });
    assert.deepStrictEqual(parsePagination({ page: '3', limit: '100' }), { page: 3, limit: 100 });
});

test('refuses anything else', () => {
    for(const value of ['0', '-1', '1.5', 'abc', '', '101', ['1', '2']]) {
        assert.throws(() => parsePagination({ limit: value }), { statusCode: 400 });
    }
    assert.throws(() => parsePagination({ page: '0' }), { statusCode: 400 });
});
