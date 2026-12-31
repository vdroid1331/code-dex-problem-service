const assert = require('node:assert');
const { test } = require('node:test');

const { toTests } = require('./shellBuild');
const specs = require('./shellSpecs');

const inputsOf = slug => toTests(specs.find(spec => spec.slug === slug)).map(({ input }) => input);

test('Tests of problems about files keep the promises of the statement', () => {
    for(const spec of specs) {
        const inputs = toTests(spec).map(({ input }) => input);
        assert.ok(inputs.length >= 8 && new Set(inputs).size === inputs.length, spec.slug);
        assert.ok(!inputs.some(input => /^\s|\s$|^$/m.test(input)), `${spec.slug}: a line starts or ends with a space`);
    }
    for(const input of inputsOf('word-frequency')) {
        const counts = Object.values(Object.groupBy(input.split(/\s+/), word => word)).map(({ length }) => length);
        assert.strictEqual(new Set(counts).size, counts.length, 'two words are there as often');
        assert.match(input, /^[a-z \n]+$/);
    }
    for(const input of inputsOf('transpose-file')) assert.strictEqual(new Set(input.split('\n').map(line => line.split(' ').length)).size, 1);
});
