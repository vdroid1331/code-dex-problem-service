const assert = require('node:assert');
const { test } = require('node:test');

const specs = require('./frameSpecs');
const { Random } = require('./random');

test('Every DataFrame problem makes rows that fit its tables, and the same ones each time', () => {
    assert.strictEqual(new Set(specs.map(({ slug }) => slug)).size, 16);
    for(const { slug, tables, make, call, solution } of specs) {
        assert.ok(solution.includes(`def ${call}(`), slug);
        for(const size of [1, 2, 5, 40, 100]) {
            const rows = make(new Random(slug), size);
            assert.deepStrictEqual(make(new Random(slug), size), rows, slug);
            assert.deepStrictEqual(Object.keys(rows), Object.keys(tables), slug);
            for(const [name, columns] of Object.entries(tables)) {
                assert.ok(rows[name].length > 0, `${slug}: ${name} of size ${size}`);
                for(const row of rows[name]) {
                    const fits = Object.values(columns).every((type, i) => row[i] === null || typeof row[i] === (type === 'object' ? 'string' : 'number'));
                    assert.ok(row.length === Object.keys(columns).length && fits, `${slug}: ${JSON.stringify(row)}`);
                }
            }
        }
    }
});
