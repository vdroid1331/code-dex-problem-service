// The problems that only exist in JavaScript and TypeScript.
// code: what users write, see scriptDriver.js. names: what each line of the input is.
// solve: called with these lines as values. scriptDriver.js has $now, $row, $sleep and $settle.
// samples: [lines, output]. tests: more lines, without outputs.
const J = JSON.stringify;
const FN = '(...args: any[]) => any';
const PROMISES = '(() => Promise<any>)[]';

/** A value of JSON, at most this deep. */
function json(r, depth, leaf = () => r.pick([r.int(-50, 50), r.text(r.int(1, 4)), true, false, null, 0])) {
    if(depth === 0 || r.chance(0.3)) return leaf();
    if(r.chance(0.5)) return r.many(r.int(0, 4), () => json(r, depth - 1, leaf));
    return Object.fromEntries(r.many(r.int(0, 4), () => [r.pick('abcdefgh'), json(r, depth - 1, leaf)]));
}
/** The same, but always a list or an object. */
function nested(r, depth, leaf) {
    for(;;) {
        const value = json(r, depth, leaf);
        if(value !== null && typeof value === 'object') return value;
    }
}
/** Another value that is mostly the same. */
function changed(r, value) {
    if(r.chance(0.12)) return json(r, 1);
    if(Array.isArray(value)) return value.map(item => changed(r, item)).slice(0, r.chance(0.8) ? undefined : -1);
    if(value && typeof value === 'object') return Object.fromEntries(r.shuffle(Object.entries(value)).filter(() => r.chance(0.9)).map(([key, item]) => [key, changed(r, item)]));
    return value;
}
const wrapped = (depth, value) => '['.repeat(depth) + value + ']'.repeat(depth);
/** Lists in lists with numbers. */
const lists = (r, count, depth) => r.many(count, () => depth > 0 && r.chance(0.35) ? lists(r, r.int(0, 4), depth - 1) : r.int(-1000, 1000));

const resolves = (value, ms) => `() => new Promise(resolve => setTimeout(() => resolve(${J(value)}), ${ms}))`;
const rejects = (value, ms) => `() => new Promise((resolve, reject) => setTimeout(() => reject(${J(value)}), ${ms}))`;
/** Functions that settle at different times. */
const tasks = (r, count, rejected) => `[${r.distinct(count, 1, 100).map(at => (r.chance(rejected) ? rejects(`Error ${at}`, at * 10) : resolves(r.int(-99, 99), at * 10))).join(', ')}]`;
/** Calls in the order of their time, which ends in 0. */
const calls = (r, count, most, make) => J(r.rising(count, 0, most / 10).map(t => make(t * 10)));
const NUMBER_FUNCTIONS = ['x => x + 1', 'x => 2 * x', 'x => -x', 'x => x - 7', 'x => x % 10', 'x => Math.abs(x)'];
const REST_FUNCTIONS = ['(...args) => args.length', '(...args) => args.join("-")', '(a, b) => a + b', '(a, b, c) => [c, b, a]', 'function (a) { return a * 2; }'];

const throttled = {
    names: ['t', 'calls'], hasTime: true,
    tests: (r, delay) => [[101, '[{"t":0,"inputs":[]}]'], ...[1, 2, 3, 5, 8, 10, 10, 10, 10].map(count => [delay(), calls(r, count, 600, t => ({ t, inputs: r.ints(r.int(0, 3), 0, 9) }))])]
};
const solveCalls = name => `async (t, calls) => {
        const log = [];
        const changed = ${name}((...inputs) => { log.push($row({ t: $now, inputs })); }, t);
        for (const call of calls) setTimeout(() => changed(...call.inputs), call.t);
        await $sleep(calls.at(-1).t + (calls.length + 2) * t + 5);
        return log;
    }`;
const solveCancel = `async (fn, args, t, cancelTimeMs) => {
        const log = [];
        const cancel = cancellable((...given) => { const time = $now; const returned = fn(...given); log.push($row({ time, returned })); return returned; }, args, t);
        setTimeout(cancel, cancelTimeMs);
        await $sleep(cancelTimeMs + 3 * t);
        return log;
    }`;

module.exports = [
    {
        slug: 'check-if-object-instance-of-class', names: ['func'], scope: ['checkIfInstanceOf'], code: { functions: ['checkIfInstanceOf(obj: any, classFunction: any): boolean'] }, solve: 'func => func()',
        samples: [[['() => checkIfInstanceOf(new Date(), Date)'], 'true'], [['() => { class Animal {}; class Dog extends Animal {}; return checkIfInstanceOf(new Dog(), Animal); }'], 'true'], [['() => checkIfInstanceOf(Date, Date)'], 'false'], [['() => checkIfInstanceOf(5, Number)'], 'true']],
        tests: () => ['"a", String', 'null, null', 'undefined, undefined', 'null, Object', 'undefined, Object', '[], Array', '[], Object', '{}, Array', 'Date, Function', '5, String', 'Symbol("a"), Symbol', '5n, BigInt', '() => 1, Function', 'Object.create(null), Object', '5, undefined', 'new Date(), null', 'true, Boolean', '0, Number', '"", String', 'false, Object', 'new Map(), Set', 'new (class A extends Map {})(), Map'].map(args => [`() => checkIfInstanceOf(${args})`])
    },
    {
        slug: 'array-prototype-last', names: ['nums'], code: { prototype: 'Array', functions: ['last(): any'] }, solve: 'nums => nums.last()',
        samples: [[['[null,{},3]'], '3'], [['[]'], '-1']],
        tests: r => [['[0]'], ['[1,null]'], ['[false]'], ['[1,""]'], ['[[]]'], ['[5,{"b":1,"a":[2]}]'], ...[2, 9, 100, 1000].map(n => [J(r.ints(n, -9, 9))])]
    },
    {
        slug: 'counter', names: ['n', 'calls'], code: { functions: ['createCounter(n: number): () => number'] }, solve: '(n, calls) => { const counter = createCounter(n); return calls.map(() => counter()); }',
        samples: [[['10', '["call","call","call"]'], '[10,11,12]'], [['-2', '["call","call","call","call","call"]'], '[-2,-1,0,1,2]']],
        tests: r => [['0', '[]'], ['0', '["call"]'], ['-1', '["call","call"]'], ...[4, 20, 300, 1000, 1000].map(n => [r.int(-1000, 1000), J(Array(n).fill('call'))])]
    },
    {
        slug: 'sleep', names: ['millis'], hasTime: true, code: { kind: 'async', functions: ['sleep(millis: number): Promise<void>'] }, solve: 'async millis => { await sleep(millis); return $now; }',
        samples: [[['100'], '100'], [['200'], '200']], tests: r => [[1], [2], [1000], [999], ...r.distinct(6, 3, 998).map(ms => [ms])]
    },
    {
        slug: 'cache-with-time-limit', names: ['actions', 'values', 'timeDelays'], hasTime: true,
        code: { className: 'TimeLimitedCache', create: '', methods: ['set(key: number, value: number, duration: number): boolean', 'get(key: number): number', 'count(): number'] },
        solve: `async (actions, values, timeDelays) => {
        const cache = new TimeLimitedCache();
        const results = await Promise.all(actions.slice(1).map(async (action, i) => {
            await $sleep(timeDelays[i + 1]);
            return cache[action](...values[i + 1]);
        }));
        return [null, ...results];
    }`,
        samples: [[['["TimeLimitedCache","set","get","count","get"]', '[[],[1,42,100],[1],[],[1]]', '[0,0,50,50,150]'], '[null,false,42,1,-1]'], [['["TimeLimitedCache","set","set","get","get","get","count"]', '[[],[1,42,50],[1,50,100],[1],[1],[1],[]]', '[0,0,40,50,120,200,250]'], '[null,false,true,50,50,-1,0]']],
        tests: r => [2, 4, 8, 15, 30, 60, 99, 99, 99].map(count => {
            const keys = r.int(1, 6);
            const times = r.sorted(count, 0, 145).map(t => t * 10);
            const actions = times.map(() => r.pick(['set', 'set', 'get', 'get', 'count']));
            return [J(['TimeLimitedCache', ...actions]), J([[], ...actions.map(action => action === 'count' ? [] : action === 'get' ? [r.int(1, keys)] : [r.int(1, keys), r.int(0, 100), r.int(0, r.pick([10, 99])) * 10 + 5])]), J([0, ...times])];
        })
    },
    {
        slug: 'memoize', names: ['fnName', 'actions', 'values'], code: { types: `type Fn = ${FN.replace('any[]', 'number[]').replace('=> any', '=> number')};`, functions: ['memoize(fn: Fn): Fn'] },
        solve: `(fnName, actions, values) => {
        const fib = (n) => (n <= 1 ? 1 : fib(n - 1) + fib(n - 2));
        const factorial = (n) => (n <= 1 ? 1 : n * factorial(n - 1));
        const fn = { sum: (a, b) => a + b, fib, factorial }[fnName];
        let count = 0;
        const memoized = memoize((...args) => { count++; return fn(...args); });
        return actions.map((action, i) => (action === "call" ? memoized(...values[i]) : count));
    }`,
        samples: [[['"sum"', '["call","call","getCallCount","call","getCallCount"]', '[[2,2],[2,2],[],[1,2],[]]'], '[4,4,1,3,2]'], [['"factorial"', '["call","call","call","getCallCount","call","getCallCount"]', '[[2],[3],[2],[],[3],[]]'], '[2,6,2,2,6,2]'], [['"fib"', '["call","getCallCount"]', '[[5],[]]'], '[8,1]']],
        tests: r => [['"sum"', '["call","call","getCallCount"]', '[[3,2],[2,3],[]]'], ['"sum"', '["call","call","getCallCount"]', '[[1,12],[11,2],[]]'], ['"sum"', '["call","call","getCallCount"]', '[[0,0],[0,0],[]]'], ['"sum"', '["getCallCount"]', '[[]]'],
            ...[['sum', 10, 3], ['fib', 20, 10], ['factorial', 20, 10], ['sum', 500, 9], ['sum', 10000, 100000], ['sum', 10000, 40]].map(([name, count, most]) => {
                const actions = r.many(count, () => r.chance(0.8) ? 'call' : 'getCallCount');
                return [J(name), J(actions), J(actions.map(action => action === 'call' ? r.ints(name === 'sum' ? 2 : 1, name === 'sum' ? 0 : 1, most) : []))];
            })]
    },
    {
        slug: 'snail-traversal', names: ['nums', 'rowsCount', 'colsCount'], code: { prototype: 'Array', functions: ['snail(rowsCount: number, colsCount: number): number[][]'] }, solve: '(nums, rowsCount, colsCount) => nums.snail(rowsCount, colsCount)',
        samples: [[['[19,10,3,7,9,8,5,2,1,17,16,14,12,18,6,13,11,20,4,15]', '5', '4'], '[[19,17,16,15],[10,1,14,4],[3,2,12,20],[7,5,18,11],[9,8,6,13]]'], [['[1,2,3,4]', '1', '4'], '[[1,2,3,4]]'], [['[1,3]', '2', '2'], '[]']],
        tests: r => [['[7]', 1, 1], ['[1,2,3]', 3, 1], ['[]', 1, 1], ['[1,2,3,4,5]', 2, 2], ...[[2, 3], [3, 3], [10, 12], [250, 1], [1, 250], [10, 25]].map(([m, n]) => [J(r.ints(m * n, 1, 1000)), m, n])]
    },
    {
        slug: 'flatten-deeply-nested-array', names: ['arr', 'n'], code: { types: 'type MultiDimensionalArray = (number | MultiDimensionalArray)[];', functions: ['flat(arr: MultiDimensionalArray, n: number): MultiDimensionalArray'] }, solve: '(arr, n) => flat(arr, n)',
        samples: [[['[1,2,3,[4,5,6],[7,8,[9,10,11],12],[13,14,15]]', '0'], '[1,2,3,[4,5,6],[7,8,[9,10,11],12],[13,14,15]]'], [['[1,2,3,[4,5,6],[7,8,[9,10,11],12],[13,14,15]]', '1'], '[1,2,3,4,5,6,7,8,[9,10,11],12,13,14,15]'], [['[[1,2,3],[4,5,6],[7,8,[9,10,11],12],[13,14,15]]', '2'], '[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15]']],
        tests: r => [['[]', 0], ['[]', 5], ['[[]]', 1], ['[[[]]]', 1], [wrapped(500, 7), 499], [wrapped(500, 7), 20], ...[[5, 3, 1], [10, 5, 2], [40, 6, 4], [2000, 8, 3], [2000, 8, 1000]].map(([count, depth, n]) => [J(lists(r, count, depth)), n])]
    },
    {
        slug: 'array-reduce-transformation', names: ['nums', 'fn', 'init'], code: { types: 'type Fn = (accum: number, curr: number) => number;', functions: ['reduce(nums: number[], fn: Fn, init: number): number'] }, solve: '(nums, fn, init) => reduce(nums, fn, init)',
        samples: [[['[1,2,3,4]', 'function sum(accum, curr) { return accum + curr; }', '0'], '10'], [['[1,2,3,4]', 'function sum(accum, curr) { return accum + curr * curr; }', '100'], '130'], [['[]', 'function sum(accum, curr) { return 0; }', '25'], '25']],
        tests: r => [['[5]', '(a, b) => a - b', 3], ...['(a, b) => a + b', '(a, b) => a - b', '(a, b) => (a * 31 + b) % 1009', '(a, b) => Math.max(a, b)', '(a, b) => b'].flatMap((fn, i) => [[J(r.ints(4 + i, 0, 9)), fn, r.int(0, 9)], [J(r.ints(1000, 0, 1000)), fn, r.int(0, 1000)]])]
    },
    {
        slug: 'debounce', ...throttled, code: { types: `type F = ${FN};`, functions: ['debounce(fn: F, t: number): F'] }, solve: solveCalls('debounce'),
        samples: [[['50', '[{"t":50,"inputs":[1]},{"t":75,"inputs":[2]}]'], '[{"t":125,"inputs":[2]}]'], [['20', '[{"t":50,"inputs":[1]},{"t":100,"inputs":[2]}]'], '[{"t":70,"inputs":[1]},{"t":120,"inputs":[2]}]'], [['150', '[{"t":50,"inputs":[1,2]},{"t":300,"inputs":[3,4]},{"t":300,"inputs":[5,6]}]'], '[{"t":200,"inputs":[1,2]},{"t":450,"inputs":[5,6]}]']],
        tests: r => throttled.tests(r, () => r.int(1, 12) * 10 + 5)
    },
    {
        slug: 'json-deep-equal', names: ['o1', 'o2'], code: { functions: ['areDeeplyEqual(o1: any, o2: any): boolean'] }, solve: '(o1, o2) => areDeeplyEqual(o1, o2)',
        samples: [[['{"a":[1,2],"b":null}', '{"b":null,"a":[1,2]}'], 'true'], [['{"a":[1,2]}', '{"a":[2,1]}'], 'false'], [['"5"', '5'], 'false']],
        tests: r => [['null', 'null'], ['null', '{}'], ['{}', 'null'], ['[]', '{}'], ['{}', '[]'], ['0', 'false'], ['0', '0'], ['{"a":1}', '{"b":1}'], ['{"a":null}', '{"b":null}'], ['[1]', '[1,2]'], ['{"a":1}', '{"a":1,"b":2}'], ['["1"]', '{"0":"1"}'], [wrapped(500, 1), wrapped(500, 1)], [wrapped(500, 1), wrapped(500, 2)],
            ...[2, 3, 4, 6, 7].flatMap(depth => { const value = nested(r, depth); return [[J(value), J(value)], [J(value), J(changed(r, value))]]; })]
    },
    {
        slug: 'function-composition', names: ['functions', 'x'], code: { types: 'type F = (x: number) => number;', functions: ['compose(functions: F[]): F'] }, solve: '(functions, x) => compose(functions)(x)',
        samples: [[['[x => x + 1, x => x * x, x => 2 * x]', '4'], '65'], [['[x => 10 * x, x => 10 * x, x => 10 * x]', '1'], '1000'], [['[]', '42'], '42']],
        tests: r => [['[x => x - 3]', 0], ['[]', 0], ...[2, 3, 5, 12, 200, 1000].map(n => [`[${r.many(n, () => r.pick(n > 20 ? NUMBER_FUNCTIONS.filter(text => !text.includes('2 *')) : NUMBER_FUNCTIONS)).join(', ')}]`, r.int(-1000, 1000)])]
    },
    {
        slug: 'memoize-ii', names: ['getInputs', 'fn'], code: { types: `type Fn = ${FN};`, functions: ['memoize(fn: Fn): Fn'] },
        solve: `(getInputs, fn) => {
        let calls = 0;
        const memoized = memoize((...args) => { calls++; return fn(...args); });
        return getInputs().map((args) => { const val = memoized(...args); return $row({ val, calls }); });
    }`,
        samples: [[['() => [[2,2],[2,2],[1,2]]', 'function (a, b) { return a + b; }'], '[{"val":4,"calls":1},{"val":4,"calls":1},{"val":3,"calls":2}]'], [['() => [[{},{}],[{},{}],[{},{}]]', 'function (a, b) { return ({...a, ...b}); }'], '[{"val":{},"calls":1},{"val":{},"calls":2},{"val":{},"calls":3}]'], [['() => { const o = {}; return [[o,o],[o,o],[o,o]]; }', 'function (a, b) { return ({...a, ...b}); }'], '[{"val":{},"calls":1},{"val":{},"calls":1},{"val":{},"calls":1}]']],
        tests: r => [['() => [[1],["1"],[1],["1"]]', 'a => typeof a'], ['() => [[null],[undefined],[null],["null"]]', 'a => String(a)'], ['() => [[1,2],[1],[1,2],[2,1],[1]]', '(...args) => args.length'], ['() => [[],[],[1]]', '(...args) => args.length'], ['() => [["a,b"],["a","b"],["a,b"]]', '(...args) => args.join("|")'], ['() => { const a = {}, b = {}; return [[a,b],[b,a],[a,b],[a],[b],[a]]; }', '(...args) => args.length'], ['() => { const f = () => 1; return [[f],[() => 1],[f]]; }', 'f => f()'], ['() => [[1],[2],[1]]', 'a => undefined'],
            ...[20, 300, 3000].map(n => [`() => ${J(r.many(n, () => r.ints(r.int(1, 3), 0, 5)))}`, '(...args) => args.reduce((a, b) => a * 7 + b, 0)'])]
    },
    {
        slug: 'group-by', names: ['array', 'fn'], code: { prototype: 'Array', functions: ['groupBy(fn: (item: any) => string): Record<string, any[]>'] }, solve: '(array, fn) => array.groupBy(fn)',
        samples: [[['[{"id":"1"},{"id":"1"},{"id":"2"}]', 'function (item) { return item.id; }'], '{"1":[{"id":"1"},{"id":"1"}],"2":[{"id":"2"}]}'], [['[[1,2,3],[1,3,5],[1,5,9]]', 'function (list) { return String(list[0]); }'], '{"1":[[1,2,3],[1,3,5],[1,5,9]]}'], [['[1,2,3,4,5,6,7,8,9,10]', 'function (n) { return String(n > 5); }'], '{"false":[1,2,3,4,5],"true":[6,7,8,9,10]}']],
        tests: r => [['[]', 'String'], ['[0]', 'String'], ['["a","b"]', '() => ""'], ...[8, 40, 500, 10000].flatMap(n => [[J(r.ints(n, -50, 50)), 'n => String(n % 7)'], [J(r.texts(n, 1, 3)), 'text => text[0]']])]
    },
    {
        slug: 'curry', names: ['fn', 'inputs'], code: { functions: ['curry(fn: Function): Function'] }, solve: '(fn, inputs) => inputs.reduce((curried, args) => curried(...args), curry(fn))',
        samples: [[['(a, b, c) => a * b - c', '[[4],[5,6]]'], '14'], [['(a, b) => [a, b]', '[[],[1],[],[2]]'], '[1,2]'], [['() => 7', '[[]]'], '7']],
        tests: r => [['a => a', '[[5]]'], ['(a, b) => a - b', '[[1,2]]'], ['(a, b, c) => [c, a, b]', '[[],[],[],[7,8,9]]'], ['function () { return arguments.length; }', '[[]]'], ...[3, 5, 8, 20, 300].flatMap(n => r.many(2, () => {
            const inputs = [];
            for(let left = n; left > 0;) {
                const size = r.int(0, Math.min(left, 4));
                inputs.push(r.ints(size, 0, 100000));
                left -= size;
            }
            const names = r.many(n, i => `a${i}`);
            return [`(${names.join(', ')}) => ${names.map((name, i) => (i % 2 ? '- ' : i ? '+ ' : '') + name).join(' ')}`, J(inputs)];
        }))]
    },
    {
        slug: 'convert-object-to-json-string', names: ['object'], isText: true, code: { functions: ['jsonStringify(object: any): string'] }, solve: 'object => jsonStringify(object)',
        samples: [[['{"b":[1,"two",null],"a":{}}'], '{"b":[1,"two",null],"a":{}}'], [['"word"'], '"word"'], [['false'], 'false']],
        tests: r => [['null'], ['0'], ['-3.5'], ['""'], ['[]'], ['{}'], ['[[],[{}],""]'], ['{"a":true,"b":[false]}'], [wrapped(500, 'null')], ...[2, 3, 4, 5, 6, 7, 7].map(depth => [J(nested(r, depth))]), [J(r.many(3000, () => json(r, 2)))]]
    },
    {
        slug: 'filter-elements-from-array', names: ['arr', 'fn'], code: { types: 'type Fn = (n: number, i: number) => any;', functions: ['filter(arr: number[], fn: Fn): number[]'] }, solve: '(arr, fn) => filter(arr, fn)',
        samples: [[['[0,10,20,30]', 'function greaterThan10(n) { return n > 10; }'], '[20,30]'], [['[1,2,3]', 'function firstIndex(n, i) { return i === 0; }'], '[1]'], [['[-2,-1,0,1,2]', 'function plusOne(n) { return n + 1 }'], '[-2,0,1,2]']],
        tests: r => [['[]', 'n => true'], ['[1,2]', 'n => ""'], ['[1,2]', 'n => "0"'], ...['n => n > 0', '(n, i) => i % 3', 'n => n % 2 === 0', '(n, i) => n > i', 'n => NaN'].flatMap(fn => [[J(r.ints(8, -20, 20)), fn], [J(r.ints(1000, -1000000000, 1000000000)), fn]])]
    },
    {
        slug: 'apply-transform-over-each-element-in-array', names: ['arr', 'fn'], code: { types: 'type Fn = (n: number, i: number) => number;', functions: ['map(arr: number[], fn: Fn): number[]'] }, solve: '(arr, fn) => map(arr, fn)',
        samples: [[['[1,2,3]', 'function plusone(n) { return n + 1; }'], '[2,3,4]'], [['[1,2,3]', 'function plusI(n, i) { return n + i; }'], '[1,3,5]'], [['[10,20,30]', 'function constant() { return 42; }'], '[42,42,42]']],
        tests: r => [['[]', 'n => n'], ...['n => n * 2', '(n, i) => n * i', '(n, i) => i', 'n => -n', '(n, i) => i % 2 ? n : 0'].flatMap(fn => [[J(r.ints(7, -20, 20)), fn], [J(r.ints(1000, -1000000, 1000000)), fn]])]
    },
    {
        slug: 'promise-pool', names: ['functions', 'n'], hasTime: true, code: { types: 'type F = () => Promise<any>;', kind: 'async', functions: ['promisePool(functions: F[], n: number): Promise<any>'] },
        solve: `async (functions, n) => {
        const times = [];
        await promisePool(functions.map((run, i) => async () => { const value = await run(); times[i] = $now; return value; }), n);
        return [times, $now];
    }`,
        samples: [[[`[${[200, 100, 100].map(ms => `() => new Promise(resolve => setTimeout(resolve, ${ms}))`).join(', ')}]`, '2'], '[[200,100,200],200]'], [[`[${[50, 70].map(ms => `() => new Promise(resolve => setTimeout(resolve, ${ms}))`).join(', ')}]`, '1'], '[[50,120],120]']],
        tests: r => [[1, 1], [1, 5], [3, 2], [4, 9], [6, 3], [10, 1], [10, 2], [10, 4], [10, 10]].map(([count, n]) => [`[${r.distinct(count, 1, 50).map(ms => `() => new Promise(resolve => setTimeout(resolve, ${ms * 10}))`).join(', ')}]`, n])
    },
    {
        slug: 'promise-time-limit', names: ['fn', 'inputs', 't'], hasTime: true, code: { types: 'type Fn = (...params: any[]) => Promise<any>;', functions: ['timeLimit(fn: Fn, t: number): Fn'] }, solve: '(fn, inputs, t) => $settle(timeLimit(fn, t)(...inputs), "time")',
        samples: [[['async (n) => { await new Promise(res => setTimeout(res, 100)); return n * n; }', '[5]', '50'], '{"rejected":"Time Limit Exceeded","time":50}'], [['async (n) => { await new Promise(res => setTimeout(res, 100)); return n * n; }', '[5]', '150'], '{"resolved":25,"time":100}'], [['async (a, b) => { await new Promise(res => setTimeout(res, 120)); return a + b; }', '[5,10]', '150'], '{"resolved":15,"time":120}'], [['async () => { throw "Error"; }', '[]', '1000'], '{"rejected":"Error","time":0}']],
        tests: r => [['async () => undefined', '[]', 10], ['async (...args) => args', '[1,"a",null]', 10], ...r.many(10, () => {
            const ms = r.int(1, 50) * 10;
            const end = r.pick(['return args.length;', 'return args;', 'throw "Failed";']);
            return [`async (...args) => { await new Promise(res => setTimeout(res, ${ms})); ${end} }`, J(r.ints(r.int(0, 10), 0, 9)), Math.max(5, ms + r.pick([-95, -5, 5, 200]))];
        })]
    },
    {
        slug: 'generate-fibonacci-sequence', names: ['callCount'], code: { kind: '*', functions: ['fibGenerator(): Generator<number, any, number>'] }, solve: 'callCount => { const gen = fibGenerator(); return Array.from({ length: callCount }, () => gen.next().value); }',
        samples: [[['5'], '[0,1,1,2,3]'], [['0'], '[]']], tests: () => [1, 2, 3, 4, 10, 25, 49, 50].map(n => [n])
    },
    {
        slug: 'nested-array-generator', names: ['arr'], code: { types: 'type MultidimensionalArray = (MultidimensionalArray | number)[];', kind: '*', functions: ['inorderTraversal(arr: MultidimensionalArray): Generator<number, void, unknown>'] },
        solve: `arr => {
        const gen = inorderTraversal(arr);
        const values = [];
        for (let next = gen.next(); !next.done; next = gen.next()) values.push(next.value);
        return values;
    }`,
        samples: [[['[[[6]],[1,3],[]]'], '[6,1,3]'], [['[]'], '[]']],
        tests: r => [['[0]'], ['[[],[[]]]'], ['[1,[2,[3,[4]]],5]'], [wrapped(500, 3)], ...[[5, 2], [10, 4], [100, 6], [3000, 8]].map(([count, depth]) => [J(lists(r, count, depth)).replace(/-/g, '')])]
    },
    {
        slug: 'design-cancellable-function', names: ['generatorFunction', 'cancelledAt'], hasTime: true, code: { functions: ['cancellable<T>(generator: Generator<Promise<any>, T, unknown>): [() => void, Promise<T>]'] },
        solve: `async (generatorFunction, cancelledAt) => {
        const [cancel, promise] = cancellable(generatorFunction());
        if (cancelledAt !== null) setTimeout(cancel, cancelledAt);
        return $settle(promise);
    }`,
        samples: [[['function*() { return 42; }', '100'], '{"resolved":42}'], [['function*() { const msg = yield new Promise(res => res("Hello")); throw `Error: ${msg}`; }', 'null'], '{"rejected":"Error: Hello"}'], [['function*() { yield new Promise(res => setTimeout(res, 200)); return "Success"; }', '100'], '{"rejected":"Cancelled"}']],
        tests: () => [
            ...[null, 50, 150, 250].map(at => ['function*() { let result = 0; yield new Promise(res => setTimeout(res, 100)); result += yield new Promise(res => res(1)); yield new Promise(res => setTimeout(res, 100)); result += yield new Promise(res => res(1)); return result; }', at]),
            ...[null, 50, 150, 250].map(at => ['function*() { let result = 0; try { yield new Promise(res => setTimeout(res, 100)); result += yield new Promise(res => res(1)); yield new Promise(res => setTimeout(res, 100)); result += yield new Promise(res => res(1)); } catch (e) { return result; } return result; }', at]),
            ...[null, 30].map(at => ['function*() { try { yield new Promise((resolve, reject) => setTimeout(() => reject("Promise Rejected"), 60)); } catch (e) { return `caught ${e}`; } }', at]),
            ['function*() { yield new Promise((resolve, reject) => reject("Failed")); return 1; }', null], ['function*() { throw "At once"; }', 10],
            ['function*() { const a = yield Promise.resolve(2); const b = yield Promise.resolve(a * 3); return [a, b]; }', null], ['function*() { let sum = 0; for (let i = 0; i < 50; i++) sum += yield Promise.resolve(i); return sum; }', 5]
        ]
    },
    {
        slug: 'counter-ii', names: ['init', 'calls'], code: { types: 'type Counter = {\n    increment: () => number;\n    decrement: () => number;\n    reset: () => number;\n};', functions: ['createCounter(init: number): Counter'] }, solve: '(init, calls) => { const counter = createCounter(init); return calls.map((name) => counter[name]()); }',
        samples: [[['5', '["increment","reset","decrement"]'], '[6,5,4]'], [['0', '["increment","increment","decrement","reset","reset"]'], '[1,2,1,0,0]']],
        tests: r => [['3', '[]'], ['-1', '["reset"]'], ...[3, 8, 50, 1000, 1000].map(n => [r.int(-1000, 1000), J(r.many(n, () => r.pick(['increment', 'increment', 'decrement', 'decrement', 'decrement', 'reset'])))])]
    },
    {
        slug: 'allow-one-function-call', names: ['fn', 'calls'], code: { functions: ['once(fn: Function): (...args: any[]) => any'] },
        solve: `(fn, calls) => {
        let count = 0;
        const onceFn = once((...args) => { count++; return fn(...args); });
        return calls.map((args) => { const value = onceFn(...args); return value === undefined ? undefined : $row({ calls: count, value }); }).filter(Boolean);
    }`,
        samples: [[['(a,b,c) => (a + b + c)', '[[1,2,3],[2,3,6]]'], '[{"calls":1,"value":6}]'], [['(a,b,c) => (a * b * c)', '[[5,7,4],[2,3,6],[4,6,8]]'], '[{"calls":1,"value":140}]']],
        tests: r => [['() => 0', '[[1],[2]]'], ['() => null', '[[1],[2]]'], ['() => false', '[[1]]'], ...REST_FUNCTIONS.flatMap(fn => [1, 10].map(n => [fn, J(r.many(n, () => r.ints(r.int(3, 9), 0, 20)))]))]
    },
    {
        slug: 'create-hello-world-function', names: ['args'], code: { functions: ['createHelloWorld(): (...args: any[]) => string'] }, solve: 'args => createHelloWorld()(...args)',
        samples: [[['[]'], '"Hello World"'], [['[{},null,42]'], '"Hello World"']], tests: () => [['[1]'], ['["Bye"]'], ['[null]'], ['[[],[]]'], ['[1,2,3,4,5,6,7,8,9,10]'], ['[false]']]
    },
    {
        slug: 'array-of-objects-to-matrix', names: ['arr'], code: { functions: ['jsonToMatrix(arr: any[]): any[][]'] }, solve: 'arr => jsonToMatrix(arr)',
        samples: [[['[{"b":1,"a":2},{"c":true}]'], '[["a","b","c"],[2,1,""],["","",true]]'], [['[{"a":{"y":null}},[[5]]]'], '[["0.0","a.y"],["",null],[5,""]]']],
        tests: r => [['[{}]'], ['[{},[]]'], ['[{"a":{}},{"a":[]}]'], ['[[1,2],[3]]'], ['[{"a":""},{"b":""}]'], ['[{"a":0,"b":false,"c":null}]'], ...[[2, 2], [4, 2], [5, 3], [10, 3], [60, 4], [300, 3]].map(([n, depth]) => [J(r.many(n, () => nested(r, depth)))])]
    },
    {
        slug: 'throttle', ...throttled, code: { types: 'type F = (...args: any[]) => void;', functions: ['throttle(fn: F, t: number): F'] }, solve: solveCalls('throttle'),
        samples: [[['61', '[{"t":10,"inputs":[1]},{"t":30,"inputs":[2]},{"t":50,"inputs":[3]}]'], '[{"t":10,"inputs":[1]},{"t":71,"inputs":[3]}]'], [['31', '[{"t":0,"inputs":[4,5]},{"t":40,"inputs":[6]}]'], '[{"t":0,"inputs":[4,5]},{"t":40,"inputs":[6]}]']],
        tests: r => throttled.tests(r, () => r.int(1, 12) * 10 + 1)
    },
    {
        slug: 'chunk-array', names: ['arr', 'size'], code: { functions: ['chunk(arr: any[], size: number): any[][]'] }, solve: '(arr, size) => chunk(arr, size)',
        samples: [[['[1,2,3,4,5]', '1'], '[[1],[2],[3],[4],[5]]'], [['[1,9,6,3,2]', '3'], '[[1,9,6],[3,2]]'], [['[8,5,3,2,6]', '6'], '[[8,5,3,2,6]]'], [['[]', '1'], '[]']],
        tests: r => [['[1]', 1], ['[1,2,3,4]', 2], ['[1,2,3,4]', 4], ['[null,"",[1],{"a":0}]', 3], ...[[9, 2], [100, 7], [1000, 1], [5000, 64]].map(([n, size]) => [J(r.ints(n, 0, 99)), size])]
    },
    {
        slug: 'infinite-method-object', names: ['method'], code: { functions: ['createInfiniteObject(): Record<string, () => string>'] }, solve: 'method => createInfiniteObject()[method]()',
        samples: [[['"fly"'], '"fly"'], [['"any name!"'], '"any name!"']], tests: r => [['""'], ['"toString"'], ['"constructor"'], ['"hasOwnProperty"'], ['"0"'], ['"then"'], [J('~!x|^ 7.(')], [J(r.text(1000))], [J(r.text(20, 'aB3$_ -"\\'))]]
    },
    {
        slug: 'immutability-helper', names: ['obj', 'mutators'], code: { className: 'ImmutableHelper', create: 'obj: any', methods: ['produce(mutator: (proxy: any) => void): any'] },
        solve: `(obj, mutators) => {
        const before = $text(obj);
        const helper = new ImmutableHelper(obj);
        const results = mutators.map((mutator) => helper.produce(mutator));
        if ($text(obj) !== before) throw new Error("The original object was changed");
        return results;
    }`,
        samples: [[['{"n":1,"list":[1,2]}', '[proxy => { proxy.n += 5; }, proxy => { proxy.list[0] = proxy.n + 8; }]'], '[{"list":[1,2],"n":6},{"list":[9,2],"n":1}]'], [['{"a":{"b":{"c":3}}}', '[proxy => { const b = proxy.a.b; b.c = b.c * 2; b.d = b.c + 1; }]'], '[{"a":{"b":{"c":6,"d":7}}}]']],
        tests: r => [
            ['[1,2,3]', '[p => { p[1] = 5; p[2] += p[1]; }, p => {}, p => { p[0] = p[2]; }]'], ['{"n":-3}', '[p => { p.n *= 4; }, p => { p.n = String(p.n); }]'], ['{"pair":[[1,2],[3,4]]}', '[p => { const [a, b] = [p.pair[0], p.pair[1]]; const old = a[1]; a[1] = b[0]; b[0] = old; }]'],
            ['{"a":[{"b":1},{"b":2}],"c":"x"}', '[p => { for (let i = 0; i < p.a.length; i++) p.a[i].b *= 10; }, p => { p.c = p.c + p.a[1].b; }, p => { p.a[0].b = 0; p.a[0].b = false; p.new = ""; }]'],
            ['{"a":{"b":1}}', '[p => { p.a.b = 2; p.a.b += p.a.b; p.d = p.a.b; }]'], ['{}', '[p => { p.a = 1; }, p => { p.b = 2; }]'],
            ...[100, 2000].map(n => [J({ list: r.ints(n, 0, 99), rest: r.many(20, () => ({ x: r.int(0, 9), y: [r.int(0, 9)] })) }), `[${r.many(20, () => `p => { p.list[${r.int(0, n - 1)}] += ${r.int(1, 9)}; p.rest[${r.int(0, 19)}].y[0] = p.list[${r.int(0, n - 1)}]; }`).join(', ')}]`])
        ]
    },
    {
        slug: 'make-object-immutable', names: ['obj', 'fn'], code: { functions: ['makeImmutable(obj: any): any'] },
        solve: `(obj, fn) => {
        try {
            const value = fn(makeImmutable(obj));
            return $row({ value: value === undefined ? null : value, error: null });
        } catch (error) {
            return $row({ value: null, error });
        }
    }`,
        samples: [[['{"a":1}', 'obj => { obj.a = 2; return obj.a; }'], '{"value":null,"error":"Error Modifying: a"}'], [['{"list":[3,1]}', 'obj => { obj.list.sort(); return 1; }'], '{"value":null,"error":"Error Calling Method: sort"}'], [['[5,6]', 'list => list[0] + list[1]'], '{"value":11,"error":null}']],
        tests: () => [['[1,2]', 'list => { list[1] = 2; }'], ['[1,2]', 'list => { list[7] = 2; }'], ['{"x":5}', 'obj => { obj.y = 1; }'], ['{"a":{"b":{"c":1}}}', 'obj => { obj.a.b.c = 1; }'], ['{"a":{"b":{"c":1}}}', 'obj => obj.a.b.c'], ['{"a":[{"b":[1]}]}', 'obj => { obj.a[0].b[0] = 2; }'], ['{"a":[{"b":[1]}]}', 'obj => { obj.a[0].b = 2; }'],
            ...['pop()', 'push(1)', 'shift()', 'unshift(3)', 'splice(0, 1)', 'reverse()'].map(call => ['{"in":{"list":[4,2,9]}}', `obj => { obj.in.list.${call}; return "done"; }`]), ['{"p":1,"q":[]}', 'obj => Object.keys(obj).length'], ['[1,2,3]', 'list => list.map(x => x * 2)'], ['[1,2,3]', 'list => list.slice(1).length'], ['{"a":null,"b":"text"}', 'obj => [obj.a, obj.b, obj.c === undefined]'], ['[[1],[2]]', 'list => { list[1][0] = 5; }']]
    },
    {
        slug: 'call-function-with-custom-context', names: ['fn', 'args'], code: { prototype: 'Function', functions: ['callPolyfill(context: Record<any, any>, ...args: any[]): any'] }, solve: '(fn, args) => fn.callPolyfill(...args)',
        samples: [[['function add(b) { return this.a + b; }', '[{"a":5},7]'], '12'], [['function tax(price, taxRate) { return `The cost of the ${this.item} is ${price * taxRate}`; }', '[{"item":"burger"},10,1.1]'], '"The cost of the burger is 11"']],
        tests: r => [['function () { return this.x; }', '[{"x":null}]'], ['function (...args) { return args; }', '[{},1,[2],{"a":3}]'], ['function () { return Object.keys(this); }', '[{"a":1,"b":2}]'], ['function () { this.n++; return this.n; }', '[{"n":1}]'], ['function (a, b) { return [b, a, this.c]; }', '[{"c":[0]},1,2]'], ['function (...args) { return args.reduce((a, b) => a + b, this.start); }', J([{ start: 5 }, ...r.ints(99, 0, 99)])], ['function () { return arguments.length; }', '[{"x":1}]']]
    },
    {
        slug: 'event-emitter', names: ['actions', 'values'], code: { types: 'type Callback = (...args: any[]) => any;\ntype Subscription = {\n    unsubscribe: () => void;\n};', className: 'EventEmitter', methods: ['subscribe(eventName: string, callback: Callback): Subscription', 'emit(eventName: string, args: any[] = []): any[]'] },
        solve: `(actions, values) => {
        const emitter = new EventEmitter();
        const subscriptions = [];
        return actions.map((action, i) => {
            const [first, second] = values[i];
            if (action === "EventEmitter") return [];
            if (action === "subscribe") { subscriptions.push(emitter.subscribe(first, (0, eval)("(" + second + ")"))); return ["subscribed"]; }
            if (action === "unsubscribe") { const result = subscriptions[first].unsubscribe(); return ["unsubscribed", first, ...(result === undefined ? [] : [result])]; }
            return ["emitted", second === undefined ? emitter.emit(first) : emitter.emit(first, second)];
        });
    }`,
        samples: [[['["EventEmitter","emit","subscribe","subscribe","emit"]', '[[],["firstEvent"],["firstEvent","function cb1() { return 5; }"],["firstEvent","function cb1() { return 6; }"],["firstEvent"]]'], '[[],["emitted",[]],["subscribed"],["subscribed"],["emitted",[5,6]]]'], [['["EventEmitter","subscribe","emit","emit"]', '[[],["firstEvent","function cb1(...args) { return args.join(\',\'); }"],["firstEvent",[1,2,3]],["firstEvent",[3,4,6]]]'], '[[],["subscribed"],["emitted",["1,2,3"]],["emitted",["3,4,6"]]]']],
        tests: r => [3, 6, 10, 10, 60, 300].map(count => {
            const open = [];
            let made = 0;
            const steps = r.many(count, () => {
                const event = r.pick(['a', 'b', 'click']);
                if(r.chance(0.35)) {
                    open.push(made);
                    return ['subscribe', [event, `(...args) => args.length + ${made++}`]];
                }
                if(open.length > 0 && r.chance(0.3)) return ['unsubscribe', [open.splice(r.int(0, open.length - 1), 1)[0]]];
                return ['emit', r.chance(0.3) ? [event] : [event, r.ints(r.int(0, 4), 0, 9)]];
            });
            return [J(['EventEmitter', ...steps.map(([action]) => action)]), J([[], ...steps.map(([, value]) => value)])];
        })
    },
    {
        slug: 'array-wrapper', names: ['nums', 'operation'], code: { className: 'ArrayWrapper', create: 'nums: number[]', methods: ['valueOf(): number', 'toString(): string'] }, solve: '(nums, operation) => { const objects = nums.map((list) => new ArrayWrapper(list)); return operation === "Add" ? objects[0] + objects[1] : String(objects[0]); }',
        samples: [[['[[1,2],[3,4]]', '"Add"'], '10'], [['[[23,98,42,70]]', '"String"'], '"[23,98,42,70]"'], [['[[],[]]', '"Add"'], '0']],
        tests: r => [['[[]]', '"String"'], ['[[0]]', '"String"'], ['[[],[7]]', '"Add"'], ...[3, 40, 1000].flatMap(n => [[J([r.ints(n, 0, 1000), r.ints(r.int(1, n), 0, 1000)]), '"Add"'], [J([r.ints(n, 0, 1000)]), '"String"']])]
    },
    {
        slug: 'differences-between-two-objects', names: ['obj1', 'obj2'], code: { functions: ['objDiff(obj1: any, obj2: any): any'] }, solve: '(obj1, obj2) => objDiff(obj1, obj2)',
        samples: [[['{"a":1,"b":2,"c":[1,2]}', '{"a":1,"b":3,"c":[1,5,6]}'], '{"b":[2,3],"c":{"1":[2,5]}}'], [['{"x":[1]}', '{"x":{"0":1},"y":4}'], '{"x":[[1],{"0":1}]}']],
        tests: r => [['{}', '{"a":1}'], ['{"a":1}', '{}'], ['{"k":"","n":null}', '{"k":null,"n":""}'], ['{"a":{}}', '{"a":null}'], ['{"p":[0,[8,8],"x"],"q":true}', '{"q":true,"p":[0,[8],"y",1]}'], ['[]', '[]'], ['{"a":[]}', '{"a":{}}'], ['{"a":0}', '{"a":false}'], ['{"a":"1"}', '{"a":1}'], ...[2, 3, 4, 5, 6, 7].map(depth => { const value = { a: nested(r, depth), b: nested(r, depth), c: json(r, 1) }; return [J(value), J(Object.fromEntries(Object.entries(value).map(([key, item]) => [key, changed(r, item)])))]; })]
    },
    {
        slug: 'return-length-of-arguments-passed', names: ['args'], code: { functions: ['argumentsLength(...args: any[]): number'] }, solve: 'args => argumentsLength(...args)',
        samples: [[['[5]'], '1'], [['[{},null,"3"]'], '3']], tests: r => [['[]'], ['[null]'], ['[[1,2,3]]'], ['[false,0]'], [J(r.ints(100, 0, 9))], [J(r.ints(42, 0, 9))]]
    },
    {
        slug: 'to-be-or-not-to-be', names: ['func'], scope: ['expect'], code: { types: 'type ToBeOrNotToBe = {\n    toBe: (val: any) => boolean;\n    notToBe: (val: any) => boolean;\n};', functions: ['expect(val: any): ToBeOrNotToBe'] },
        solve: 'func => { try { return $row({ value: func() }); } catch (error) { return $row({ error }); } }',
        samples: [[['() => expect(5).toBe(5)'], '{"value":true}'], [['() => expect(5).toBe(null)'], '{"error":"Not Equal"}'], [['() => expect(5).notToBe(null)'], '{"value":true}']],
        tests: () => ['expect(5).notToBe(5)', 'expect("5").toBe(5)', 'expect("5").notToBe(5)', 'expect(null).toBe(undefined)', 'expect(undefined).toBe(undefined)', 'expect({}).toBe({})', 'expect([]).notToBe([])', 'expect(0).toBe(false)', 'expect(NaN).toBe(NaN)', 'expect(NaN).notToBe(NaN)', 'expect("").notToBe("")', 'expect(0).toBe(-0)'].map(text => [`() => ${text}`])
    },
    {
        slug: 'compact-object', names: ['obj'], code: { types: 'type Obj = Record<any, any> | any[];', functions: ['compactObject(obj: Obj): Obj'] }, solve: 'obj => compactObject(obj)',
        samples: [[['[null,0,false,1]'], '[1]'], [['{"a":null,"b":[false,1]}'], '{"b":[1]}'], [['[null,0,5,[0],[false,16]]'], '[5,[],[16]]']],
        tests: r => [['[]'], ['{}'], ['["",{"a":""}]'], ['[[],{}]'], ['{"a":{"b":{"c":0}}}'], [wrapped(500, 0)], ...[2, 3, 4, 5, 6, 7].map(depth => [J(nested(r, depth))]), [J(r.many(3000, () => json(r, 2)))]]
    },
    {
        slug: 'timeout-cancellation', names: ['fn', 'args', 't', 'cancelTimeMs'], hasTime: true, code: { functions: ['cancellable(fn: Function, args: any[], t: number): Function'] }, solve: solveCancel,
        samples: [[['(x) => x * 5', '[2]', '20', '50'], '[{"time":20,"returned":10}]'], [['(x) => x**2', '[2]', '100', '50'], '[]'], [['(x1, x2) => x1 * x2', '[2,4]', '30', '100'], '[{"time":30,"returned":8}]']],
        tests: r => REST_FUNCTIONS.flatMap(fn => r.many(2, i => { const t = r.int(3, 100) * 10; return [fn, J(r.ints(r.int(3, 10), 0, 9)), t, Math.max(10, t + (i ? 5 : -5) * r.pick([1, 3]))]; }))
    },
    {
        slug: 'execute-asynchronous-functions-in-parallel', names: ['functions'], hasTime: true, code: { types: 'type Fn<T> = () => Promise<T>;', functions: ['promiseAll<T>(functions: Fn<T>[]): Promise<T[]>'] },
        solve: 'async functions => { const { resolved, ...rest } = await $settle(promiseAll(functions)); return $row("rejected" in rest ? { t: $now, rejected: rest.rejected } : { t: $now, resolved }); }',
        samples: [[['[() => new Promise(resolve => setTimeout(() => resolve(5), 200))]'], '{"t":200,"resolved":[5]}'], [['[() => new Promise(resolve => setTimeout(() => resolve(1), 200)), () => new Promise((resolve, reject) => setTimeout(() => reject("Error"), 100))]'], '{"t":100,"rejected":"Error"}'], [['[() => new Promise(resolve => setTimeout(() => resolve(4), 50)), () => new Promise(resolve => setTimeout(() => resolve(10), 150)), () => new Promise(resolve => setTimeout(() => resolve(16), 100))]'], '{"t":150,"resolved":[4,10,16]}']],
        tests: r => [['[async () => null]'], [`[${resolves(1, 30)}, async () => 2]`], ...[[2, 0], [5, 0], [5, 0.3], [10, 0], [10, 0.2], [10, 1]].map(([count, rejected]) => [tasks(r, count, rejected)])]
    },
    {
        slug: 'join-two-arrays-by-id', names: ['arr1', 'arr2'], code: { types: 'type JSONValue = null | boolean | number | string | JSONValue[] | { [key: string]: JSONValue };\ntype ArrayType = { id: number } & Record<string, JSONValue>;', functions: ['join(arr1: ArrayType[], arr2: ArrayType[]): ArrayType[]'] }, solve: '(arr1, arr2) => join(arr1, arr2)',
        samples: [[['[{"id":1,"x":1},{"id":2,"x":9}]', '[{"id":3,"x":5}]'], '[{"id":1,"x":1},{"id":2,"x":9},{"id":3,"x":5}]'], [['[{"id":1,"x":2,"y":3},{"id":2,"x":3,"y":6}]', '[{"id":2,"x":10,"y":20},{"id":3,"x":0,"y":0}]'], '[{"id":1,"x":2,"y":3},{"id":2,"x":10,"y":20},{"id":3,"x":0,"y":0}]'], [['[{"id":1,"b":{"b":94},"v":[4,3],"y":48}]', '[{"id":1,"b":{"c":84},"v":[1,3]}]'], '[{"b":{"c":84},"id":1,"v":[1,3],"y":48}]']],
        tests: r => [['[]', '[]'], ['[]', '[{"id":5}]'], ['[{"id":10},{"id":9}]', '[]'], ['[{"id":1,"a":5}]', '[{"id":1,"a":null}]'], ...[4, 10, 100, 1500].flatMap(n => [n, 3 * n].map(most => r.many(2, () => J(r.distinct(n, 1, most).map(id => ({ id, [r.pick('abc')]: json(r, 1), [r.pick('cde')]: r.int(0, 9) }))))))]
    },
    {
        slug: 'add-two-promises', names: ['promise1', 'promise2'], code: { kind: 'async', functions: ['addTwoPromises(promise1: Promise<number>, promise2: Promise<number>): Promise<number>'] }, solve: 'async (promise1, promise2) => addTwoPromises(promise1, promise2)',
        samples: [[['new Promise(resolve => setTimeout(() => resolve(2), 20))', 'new Promise(resolve => setTimeout(() => resolve(5), 60))'], '7'], [['new Promise(resolve => setTimeout(() => resolve(10), 50))', 'new Promise(resolve => setTimeout(() => resolve(-12), 30))'], '-2']],
        tests: r => [['Promise.resolve(0)', 'Promise.resolve(0)'], ['Promise.resolve(1)', 'new Promise(resolve => setTimeout(() => resolve(-1), 90))'], ...r.many(7, () => r.many(2, () => `new Promise(resolve => setTimeout(() => resolve(${r.int(-1000, 1000)}), ${r.int(1, 99) * 10}))`))]
    },
    {
        slug: 'sort-by', names: ['arr', 'fn'], code: { functions: ['sortBy(arr: any[], fn: Function): any[]'] }, solve: '(arr, fn) => sortBy(arr, fn)',
        samples: [[['[5,4,1,2,3]', '(x) => x'], '[1,2,3,4,5]'], [['[{"x":1},{"x":0},{"x":-1}]', '(d) => d.x'], '[{"x":-1},{"x":0},{"x":1}]'], [['[[3,4],[5,2],[10,1]]', '(x) => x[1]'], '[[10,1],[5,2],[3,4]]']],
        tests: r => [['[1]', 'x => x'], ['[10,9,100,1]', 'x => x'], ['[1,2,3]', 'x => -x'], ...[6, 100, 20000].flatMap(n => [[J(r.distinct(n, -100000, 100000)), 'x => x'], [J(r.distinct(n, -100000, 100000).map(x => ({ x }))), 'item => -item.x']])]
    },
    {
        slug: 'interval-cancellation', names: ['fn', 'args', 't', 'cancelTimeMs'], hasTime: true, code: { functions: ['cancellable(fn: Function, args: any[], t: number): Function'] }, solve: solveCancel,
        samples: [[['(x) => x * 2', '[4]', '35', '190'], '[{"time":0,"returned":8},{"time":35,"returned":8},{"time":70,"returned":8},{"time":105,"returned":8},{"time":140,"returned":8},{"time":175,"returned":8}]'], [['(x1, x2) => (x1 * x2)', '[2,5]', '30', '165'], '[{"time":0,"returned":10},{"time":30,"returned":10},{"time":60,"returned":10},{"time":90,"returned":10},{"time":120,"returned":10},{"time":150,"returned":10}]'], [['(x1, x2, x3) => (x1 + x2 + x3)', '[5,1,3]', '50', '180'], '[{"time":0,"returned":9},{"time":50,"returned":9},{"time":100,"returned":9},{"time":150,"returned":9}]']],
        tests: r => REST_FUNCTIONS.flatMap(fn => r.many(2, () => [fn, J(r.ints(r.int(3, 10), 0, 9)), r.int(3, 10) * 10, r.int(1, 49) * 10 + 5]))
    },
    {
        slug: 'calculator-with-method-chaining', names: ['actions', 'values'], code: { className: 'Calculator', create: 'value: number', methods: ['add', 'subtract', 'multiply', 'divide', 'power'].map(name => `${name}(value: number): Calculator`).concat('getResult(): number') },
        solve: `(actions, values) => {
        try {
            let calculator = new Calculator(values[0]);
            for (let i = 1; i < actions.length - 1; i++) calculator = calculator[actions[i]](values[i]);
            const result = calculator.getResult();
            return typeof result === "number" ? Number(result.toFixed(5)) : result;
        } catch (error) {
            return error;
        }
    }`,
        samples: [[['["Calculator","add","subtract","getResult"]', '[10,5,7]'], '8'], [['["Calculator","multiply","power","getResult"]', '[2,5,2]'], '100'], [['["Calculator","divide","getResult"]', '[20,0]'], '"Division by zero is not allowed"']],
        tests: r => [['["Calculator","getResult"]', '[7]'], ['["Calculator","divide","getResult"]', '[1,3]'], ['["Calculator","power","getResult"]', '[5,0]'], ['["Calculator","add","divide","add","getResult"]', '[1,2,0,3]'], ...[3, 6, 12, 1000, 10000].map(n => {
            const names = r.many(n, i => n > 20 ? ['add', 'subtract', 'multiply', 'divide'][i % 4] : r.pick(['add', 'subtract', 'multiply', 'divide']));
            return [J(['Calculator', ...names, 'getResult']), J([r.int(-50, 50), ...names.map(name => ['multiply', 'divide'].includes(name) ? r.pick([2, 4, 8]) : r.int(-50, 50))])];
        })]
    },
    {
        slug: 'is-object-empty', names: ['obj'], code: { types: 'type Obj = Record<string, any> | any[];', functions: ['isEmpty(obj: Obj): boolean'] }, solve: 'obj => isEmpty(obj)',
        samples: [[['{"x":5,"y":42}'], 'false'], [['{}'], 'true'], [['[null,false,0]'], 'false']], tests: r => [['[]'], ['[null]'], ['{"a":null}'], ['{"length":0}'], ['[[]]'], ['{"":""}'], [J(r.ints(10000, 0, 9))]]
    },
    {
        slug: 'bind-function-to-context', names: ['fn', 'obj', 'inputs'], code: { prototype: 'Function', functions: ['bindPolyfill(obj: Record<any, any>): (...args: any[]) => any'] }, solve: '(fn, obj, inputs) => fn.bindPolyfill(obj)(...inputs)',
        samples: [[['function (n) { return this.price * n; }', '{"price":4}', '[3]'], '12'], [['function () { return "Hi " + this.name; }', '{"name":"Ada"}', '[]'], '"Hi Ada"']],
        tests: r => [['function () { return this; }', '{"b":1,"a":2}', '[]'], ['function (...args) { return args; }', '{}', '[1,[2],null]'], ['function () { return arguments.length; }', '{"x":1}', '[1,2,3]'], ['function (a, b) { return [b, this.c, a]; }', '{"c":{"d":0}}', '[1,2]'], ['function (...args) { return args.reduce((a, b) => a + b, this.start); }', '{"start":100}', J(r.ints(100, 0, 99))], ['function () { return this.x === undefined; }', '{"y":1}', '[]'], ['function (x) { this.n += x; return this.n; }', '{"n":1}', '[5]']]
    },
    {
        slug: 'deep-merge-of-two-objects', names: ['obj1', 'obj2'], code: { functions: ['deepMerge(obj1: any, obj2: any): any'] }, solve: '(obj1, obj2) => deepMerge(obj1, obj2)',
        samples: [[['{"a":1,"b":[1,2,3]}', '{"b":[9],"c":0}'], '{"a":1,"b":[9,2,3],"c":0}'], [['{"a":{"x":1}}', '{"a":[5]}'], '{"a":[5]}'], [['7', 'null'], 'null']],
        tests: r => [['null', '{"a":1}'], ['{"a":1}', 'null'], ['[]', '[1]'], ['{}', '{}'], ['[[],1]', '[{}]'], ['{"p":{"q":[[1,2,3],4],"r":0}}', '{"p":{"q":[[9]],"s":[5]},"t":1}'], ['{"a":{"b":1}}', '{"a":false}'], ...[2, 3, 4, 5, 6, 7].map(depth => { const value = nested(r, depth); return [J(value), J(changed(r, value))]; }), ...[3, 5].map(depth => [J(nested(r, depth)), J(nested(r, depth))])]
    },
    {
        slug: 'query-batching', names: ['queryMultiple', 't', 'calls'], hasTime: true, code: { types: 'type QueryMultipleFn = (keys: string[]) => Promise<string[]>;', className: 'QueryBatcher', create: 'queryMultiple: QueryMultipleFn, t: number', methods: ['getValue(key: string): Promise<string>'] },
        solve: `async (queryMultiple, t, calls) => {
        const batcher = new QueryBatcher(queryMultiple, t);
        return Promise.all(calls.map(async ({ key, time }) => { await $sleep(time); return $settle(batcher.getValue(key), "time"); }));
    }`,
        samples: [[['async keys => keys.map(key => key + "?")', '101', '[{"key":"x","time":0},{"key":"y","time":40},{"key":"z","time":90}]'], '[{"resolved":"x?","time":0},{"resolved":"y?","time":101},{"resolved":"z?","time":101}]'], [['async keys => { await new Promise(resolve => setTimeout(resolve, 20)); return keys.map(key => key.toUpperCase()); }', '51', '[{"key":"a","time":10},{"key":"b","time":200}]'], '[{"resolved":"A","time":30},{"resolved":"B","time":220}]']],
        tests: r => [2, 3, 5, 8, 10, 10, 10, 10].map(count => [r.pick(['async keys => keys.map(key => `${key} of ${keys.length}`)', 'async keys => { await new Promise(resolve => setTimeout(resolve, keys.length * 100)); return keys.map(key => keys.join("") + key); }']), r.int(3, 20) * 10 + 1, J(r.sorted(count, 0, 60).map((t, i) => ({ key: 'abcdefghij'[i], time: t * 10 })))])
    },
    {
        slug: 'generate-circular-array-values', names: ['arr', 'steps', 'startIndex'], code: { kind: '*', functions: ['cycleGenerator(arr: number[], startIndex: number): Generator<number, void, number>'] },
        solve: '(arr, steps, startIndex) => { const gen = cycleGenerator(arr, startIndex); return [gen.next().value, ...steps.map((step) => gen.next(step).value)]; }',
        samples: [[['[7,8,9]', '[1,1,-3]', '1'], '[8,9,7,7]'], [['[4,5,6,7]', '[-1,6,0]', '0'], '[4,7,5,5]']],
        tests: r => [['[5]', '[3,-8,0]', 0], ...[[2, 4], [5, 10], [6, 30], [100, 100], [10000, 100]].flatMap(([n, count]) => r.many(2, () => [J(r.ints(n, -10000, 10000)), J(r.ints(count, -r.pick([5, 10000]), 5)), r.int(0, n - 1)]))]
    },
    {
        slug: 'next-day', names: ['date'], code: { prototype: 'Date', functions: ['nextDay(): string'] }, solve: 'date => new Date(date).nextDay()',
        samples: [[['"2024-02-28"'], '"2024-02-29"'], [['"2025-12-31"'], '"2026-01-01"']], tests: r => [...['2023-02-28', '2024-02-29', '1900-02-28', '2000-02-28', '2015-08-31', '2018-09-30', '1999-12-31', '2021-04-30'].map(day => [J(day)]), ...r.many(6, () => [J(`${r.int(1950, 2090)}-0${r.int(1, 9)}-${r.int(10, 28)}`)])]
    },
    {
        slug: 'convert-json-string-to-object', names: ['str'], code: { functions: ['jsonParse(str: string): any'] }, solve: 'value => jsonParse(JSON.stringify(value))',
        samples: [[['{"a":[1,"b",null],"c":{"d":true}}'], '{"a":[1,"b",null],"c":{"d":true}}'], [['-12.5'], '-12.5']],
        tests: r => [['null'], ['false'], ['0'], ['""'], ['[]'], ['{}'], ['[[],{},""]'], ['"a b,c:d]}"'], ['{"a":{"a":{"a":[]}}}'], ['["true",true,"null",null,"1",1]'], [wrapped(300, 1)], ...[2, 3, 4, 5, 6, 7].map(depth => [J(nested(r, depth))]), [J(r.many(3000, () => json(r, 2)))]]
    },
    {
        slug: 'array-upper-bound', names: ['nums', 'target'], code: { prototype: 'Array', functions: ['upperBound(target: number): number'] }, solve: '(nums, target) => nums.upperBound(target)',
        samples: [[['[1,2,2,5]', '2'], '2'], [['[1,2,2,5]', '4'], '-1']], tests: r => [['[1]', 1], ['[1]', 0], ['[1]', 2], ['[3,3,3]', 3], ['[-5,-5,0]', -5], ...[8, 50, 10000].flatMap(n => r.many(3, () => { const nums = r.sorted(n, -n, n); return [J(nums), r.chance(0.8) ? r.pick(nums) : r.int(-n, n)]; }))]
    },
    {
        slug: 'undefined-to-null', names: ['obj'], code: { functions: ['undefinedToNull(obj: any): any'] }, solve: 'obj => undefinedToNull(obj)',
        samples: [[['{"a":undefined,"b":[1,undefined]}'], '{"a":null,"b":[1,null]}'], [['[{"x":0},undefined]'], '[{"x":0},null]']],
        tests: r => [['[]'], ['{}'], ['[undefined]'], ['{"a":null,"b":false,"c":""}'], ['{"a":{"b":{"c":undefined}}}'], ...[2, 3, 4, 5, 6].map(depth => [J(nested(r, depth, () => r.pick(['?', '?', 1, null, false, 'a']))).replace(/"\?"/g, 'undefined')])]
    },
    {
        slug: 'convert-callback-based-function-to-promise-based-function', names: ['fn', 'args'], code: { types: 'type CallbackFn = (callback: (data: any, error?: any) => void, ...args: any[]) => void;', functions: ['promisify(fn: CallbackFn): (...args: any[]) => Promise<any>'] }, solve: 'async (fn, args) => $settle(promisify(fn)(...args))',
        samples: [[['(callback, a, b) => callback(a - b)', '[9,4]'], '{"resolved":5}'], [['(callback, a) => callback(undefined, `no ${a}`)', '[3]'], '{"rejected":"no 3"}']],
        tests: r => [['(callback, a) => callback(0)', '[1]'], ['(callback, a) => setTimeout(() => callback(a), 50)', '[7]'], ['(callback, a) => setTimeout(() => callback(a, "late"), 50)', '[7]'], ['(callback, ...args) => callback(args)', J(r.ints(100, 0, 9))], ['(callback, a, b) => callback(a + b, "both")', '[8,1]'], ['(callback, a) => callback([a], null)', '[4]'], ['(callback, a) => { if (a > 5) callback(undefined, Error("too large")); else callback(a); }', '[6]'], ['(callback, a) => { if (a > 5) callback(undefined, Error("too large")); else callback(a); }', '[5]']]
    },
    {
        slug: 'date-range-generator', names: ['start', 'end', 'step'], code: { kind: '*', functions: ['dateRangeGenerator(start: string, end: string, step: number): Generator<string>'] }, solve: '(start, end, step) => [...dateRangeGenerator(start, end, step)]',
        samples: [[['"2024-02-27"', '"2024-03-02"', '2'], '["2024-02-27","2024-02-29","2024-03-02"]'], [['"2025-01-05"', '"2025-01-05"', '7'], '["2025-01-05"]']],
        tests: r => [['"2023-12-30"', '"2024-01-02"', 1], ['"2022-08-29"', '"2022-09-09"', 4], ['"2022-08-29"', '"2022-08-30"', 1000], ...[[10, 1], [40, 7], [365, 30], [1500, 1], [1500, 499]].map(([days, step]) => { const from = Date.UTC(r.int(1990, 2050), r.int(0, 11), r.int(1, 28)); return [...[from, from + days * 86400000].map(at => J(new Date(at).toISOString().slice(0, 10))), step]; })]
    },
    {
        slug: 'create-object-from-two-arrays', names: ['keysArr', 'valuesArr'], code: { functions: ['createObject(keysArr: any[], valuesArr: any[]): Record<string, any>'] }, solve: '(keysArr, valuesArr) => createObject(keysArr, valuesArr)',
        samples: [[['["x","y","x"]', '[1,2,3]'], '{"x":1,"y":2}'], [['[null,"null",5]', '["a","b",[]]'], '{"5":[],"null":"a"}']],
        tests: r => [['[]', '[]'], ['[true,7,"true"]', '["x","y","z"]'], ['["a","a"]', '[null,1]'], ['["a","a"]', '[false,true]'], ['[[1,2],"1,2"]', '[1,2]'], ...[5, 30, 500, 5000].map(n => [J(r.many(n, () => r.pick([r.int(0, n), String(r.int(0, n)), r.text(2), true]))), J(r.many(n, () => json(r, 1)))])]
    },
    {
        slug: 'parallel-execution-of-promises-for-individual-results-retrieval', names: ['functions'], hasTime: true, code: { functions: [`promiseAllSettled(functions: ${PROMISES}): Promise<any[]>`] }, solve: 'async functions => { const values = await promiseAllSettled(functions); return $row({ t: $now, values }); }',
        samples: [[[`[${resolves(8, 40)}, ${rejects('Broken', 70)}]`], '{"t":70,"values":[{"status":"fulfilled","value":8},{"reason":"Broken","status":"rejected"}]}']],
        tests: r => [['[async () => null]'], ['[async () => { throw "At once"; }, async () => 5]'], ...[[1, 1], [2, 0], [4, 0.5], [7, 0.5], [10, 0], [10, 1], [10, 0.4]].map(([count, rejected]) => [tasks(r, count, rejected)])]
    },
    {
        slug: 'repeat-string', names: ['str', 'times'], code: { prototype: 'String', functions: ['replicate(times: number): string'] }, solve: '(str, times) => str.replicate(times)',
        samples: [[['"ab"', '3'], '"ababab"'], [['"no"', '1'], '"no"']], tests: r => [['"a"', 1], ['" "', 5], ['"x"', 100000], ...[[5, 7], [1000, 1], [1000, 300], [3, 1023], [3, 1024]].map(([length, times]) => [J(r.text(length)), times])]
    },
    {
        slug: 'partial-function-with-placeholders', names: ['fn', 'args', 'restArgs'], code: { functions: ['partial(fn: Function, args: any[]): Function'] }, solve: '(fn, args, restArgs) => partial(fn, args)(...restArgs)',
        samples: [[['(...args) => args', '[1,"_",3]', '[2,4]'], '[1,2,3,4]'], [['(a, b, c) => a * b - c', '["_",10,"_"]', '[2,5]'], '15']],
        tests: r => [['(...args) => args', '[0]', '[1,2,3]'], ['(...args) => args', '["_"]', '[null]'], ['(...args) => args', '["_","_"]', '["_",1]'], ['(a, b, c, d) => a - b * c + d', '["_",3]', '[9,2,1]'], ...[5, 20, 300, 5000].map(n => { const args = r.many(n, () => r.chance(0.3) ? '_' : r.int(0, 99)); return ['(...args) => args', J(args), J(r.ints(args.filter(arg => arg === '_').length + r.int(1, 5), 100, 199))]; })]
    },
    {
        slug: 'factorial-generator', names: ['n'], code: { kind: '*', functions: ['factorial(n: number): Generator<number>'] }, solve: 'n => [...factorial(n)]',
        samples: [[['4'], '[1,2,6,24]'], [['0'], '[1]']], tests: () => [1, 2, 3, 5, 7, 10, 15, 18].map(n => [n])
    },
    {
        slug: 'array-prototype-foreach', names: ['arr', 'callback', 'context'], code: { prototype: 'Array', functions: ['forEach(callback: Function, context: any): void'] }, solve: '(arr, callback, context) => { const result = arr.forEach(callback, context); return result === undefined ? arr : ["returned", result]; }',
        samples: [[['[1,2,3]', '(value, i, arr) => { arr[i] = value + i; }', '{}'], '[1,3,5]'], [['[5,6]', 'function (value, i, arr) { arr[i] = this.word + value; }', '{"word":"n"}'], '["n5","n6"]']],
        tests: r => [['[]', '() => {}', '{}'], ['[4,5]', 'function (val, i, arr) { arr[i] = this; }', '{"me":[1]}'], ['["a","b"]', '(val, i, arr) => { arr[i] = arr.length + val; }', '{"x":0}'], ['[1,2,3]', '() => {}', '{}'], ...[10, 500, 10000].flatMap(n => [['(val, i, arr) => { arr[i] = val * 2; }', '{}'], ['function (val, i, arr) { this.sum += val; arr[i] = this.sum; }', '{"sum":0}']].map(rest => [J(r.ints(n, -99, 99)), ...rest]))]
    },
    {
        slug: 'custom-interval', names: ['delay', 'period', 'cancelTime'], hasTime: true, code: { functions: ['customInterval(fn: Function, delay: number, period: number): number', 'customClearInterval(id: number): void'] },
        solve: `async (delay, period, cancelTime) => {
        const times = [];
        const id = customInterval(() => { times.push($now); }, delay, period);
        if (typeof id !== "number") throw new Error("customInterval has to return a number");
        setTimeout(() => customClearInterval(id), cancelTime);
        await $sleep(cancelTime + 3000);
        return times;
    }`,
        samples: [[['30', '10', '125'], '[30,70,120]'], [['100', '50', '95'], '[]']], tests: r => [[20, 20, 995], [250, 250, 995], [20, 250, 295], [20, 20, 25], ...r.many(7, () => [r.int(2, 25) * 10, r.int(2, 25) * 10, r.int(2, 99) * 10 + 5])]
    },
    {
        slug: 'delay-the-resolution-of-each-promise', names: ['functions', 'ms'], hasTime: true, code: { functions: ['delayAll(functions: Function[], ms: number): Function[]'] },
        solve: 'async (functions, ms) => Promise.all(delayAll(functions, ms).map(async (run) => { const { resolved } = await $settle(run()); return resolved === undefined ? $now : [$now, resolved]; }))',
        samples: [[['[() => new Promise(resolve => setTimeout(resolve, 40)), () => new Promise((resolve, reject) => setTimeout(reject, 10))]', '25'], '[65,35]'], [[`[${resolves(6, 5)}]`, '100'], '[[105,6]]']],
        tests: r => [['[async () => {}]', 10], ...[[1, 0], [2, 0.5], [4, 0.3], [7, 0], [10, 0.5], [10, 1], [10, 0]].map(([count, rejected]) => [tasks(r, count, rejected), r.int(10, 500)])]
    },
    {
        slug: 'inversion-of-object', names: ['obj'], code: { functions: ['invertObject(obj: any): Record<string, any>'] }, solve: 'obj => invertObject(obj)',
        samples: [[['{"a":"x","b":"y","c":"x"}'], '{"x":["a","c"],"y":"b"}'], [['["p","q"]'], '{"p":"0","q":"1"}']],
        tests: r => [['{}'], ['[]'], ['["1","1","1"]'], ['{"a":""}'], ['{"a":"toString","b":"constructor"}'], ...[4, 30, 1000].flatMap(n => [[J(r.texts(n, 1, 2, 'abcdef'))], [J(Object.fromEntries(r.distinctTexts(n, 2, 4).map(key => [key, r.text(r.int(1, 2))])))]])]
    },
    {
        slug: 'deep-object-filter', names: ['obj', 'fn'], code: { functions: ['deepFilter(obj: any, fn: Function): any'] }, solve: '(obj, fn) => deepFilter(obj, fn)',
        samples: [[['{"a":5,"b":[1,8],"c":{"d":2}}', 'x => x > 4'], '{"a":5,"b":[8]}'], [['[[1],2]', 'x => x > 9'], 'undefined']],
        tests: r => [['[]', '() => true'], ['{}', '() => true'], ['[[],{}]', '() => true'], ['[0,null,false,""]', '() => true'], ['{"a":[[1],{"b":2}]}', 'x => typeof x === "object"'], ['{"a":null,"b":{"c":null,"d":1}}', 'x => x === null'], ...[2, 3, 4, 5, 6, 7].flatMap(depth => ['x => typeof x === "number"', 'x => Boolean(x)'].map(fn => [J(nested(r, depth)), fn]))]
    }
];
