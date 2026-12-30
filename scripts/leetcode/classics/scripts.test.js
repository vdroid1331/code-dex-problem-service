const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const { test } = require('node:test');
const vm = require('node:vm');

const { withoutTypes } = require('../verify');
const paid = require('./paid');
const { Random } = require('./random');
const { toStubs } = require('./scriptDriver');
const specs = require('./scriptSpecs');

const specOf = slug => specs.find(spec => spec.slug === slug);

/** What this solution prints for these lines, or nothing if it fails. */
function run(slug, code, lines) {
    const { endSnippet } = toStubs(specOf(slug)).find(({ language }) => language === 'JAVASCRIPT');
    const { stdout, status } = spawnSync(process.execPath, ['--input-type=commonjs', '-e', code + endSnippet], { input: lines.join('\n'), encoding: 'utf8' });
    return status === 0 ? stdout.trim() : undefined;
}

test('Every problem for JavaScript has tests with all lines, and start code that compiles', () => {
    assert.strictEqual(new Set(specs.map(({ slug }) => slug)).size, specs.length);
    for(const spec of specs) {
        const tests = [...spec.samples.map(([lines]) => lines), ...spec.tests(new Random(spec.slug))];
        assert.ok(spec.samples.length > 0 && tests.length >= 8, spec.slug);
        for(const lines of tests) assert.ok(lines.length === spec.names.length && !lines.some(line => String(line).includes('\n')), spec.slug);
        const [js, ts] = toStubs(spec);
        assert.doesNotThrow(() => new vm.Script(js.userSnippet + js.endSnippet), spec.slug);
        const [plain] = withoutTypes(ts.userSnippet + ts.endSnippet);
        assert.ok(plain, spec.slug);
        assert.doesNotThrow(() => new vm.Script(plain), spec.slug);
    }
});

test('Statements for JavaScript in our own words belong to a problem', () => {
    const slugs = specs.filter(({ slug }) => paid.statements.has(slug)).map(({ slug }) => slug);
    assert.strictEqual(slugs.length, 30);
    for(const slug of slugs) assert.doesNotMatch(paid.statements.get(slug).text, /<\/|!\[/, slug);
});

test('Timers end in their order, without waiting for them', () => {
    const started = Date.now();
    const pool = 'async function promisePool(functions, n) { const next = async () => { while(functions.length) await functions.shift()(); }; await Promise.all(Array.from({ length: n }, next)); }';
    const waits = `[${[90000, 50000, 60000].map(ms => `() => new Promise(resolve => setTimeout(resolve, ${ms}))`).join(', ')}]`;
    assert.strictEqual(run('promise-pool', pool, [waits, 2]), '[[90000,50000,110000],110000]');
    assert.strictEqual(run('promise-pool', 'const promisePool = functions => Promise.all(functions.map(run => run()));', [waits, 2]), '[[90000,50000,60000],90000]');
    assert.ok(Date.now() - started < 20000);
});

test('Intervals can be stopped, and dates come from the same clock', () => {
    const cancellable = 'function cancellable(fn, args, t) { fn(...args); const id = setInterval(fn, t, ...args); return () => clearInterval(id); }';
    assert.strictEqual(run('interval-cancellation', cancellable, ['x => x', '[1]', 40, 85]), '[{"time":0,"returned":1},{"time":40,"returned":1},{"time":80,"returned":1}]');
    const sleep = 'const sleep = async ms => { const end = Date.now() + ms; while(Date.now() < end) await new Promise(resolve => setTimeout(resolve, 7)); if(new Date().getTime() < end) throw new Error("early"); };';
    assert.strictEqual(run('sleep', sleep, [20]), '21');
});

test('A promise that never ends, a wrong type and an error are no right answers', () => {
    assert.strictEqual(run('sleep', 'const sleep = () => new Promise(() => {});', [20]), undefined);
    assert.strictEqual(run('sleep', 'const sleep = () => { throw new Error("no"); };', [20]), undefined);
    assert.strictEqual(run('convert-object-to-json-string', 'const jsonStringify = value => value;', ['5']), '5 is no string');
    assert.strictEqual(run('counter', 'const createCounter = () => () => undefined;', ['5', '["call"]']), '[undefined]');
});

test('The order of keys makes no difference, but undefined and null do', () => {
    const spread = 'const deepMerge = (a, b) => ({ ...b, ...a });';
    assert.strictEqual(run('deep-merge-of-two-objects', spread, ['{"b":1}', '{"a":2}']), '{"a":2,"b":1}');
    assert.strictEqual(run('undefined-to-null', 'const undefinedToNull = value => value;', ['{"b":undefined,"a":null}']), '{"a":null,"b":undefined}');
});
