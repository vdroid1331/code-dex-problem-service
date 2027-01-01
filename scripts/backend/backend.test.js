const assert = require('node:assert');
const { test } = require('node:test');

const Problem = require('../../src/models/problem.model');
const { parse, sources } = require('./format');
const backend = require('.');

test('problems.json has every problem in source, as it is there now', async () => {
    const made = sources();
    assert.deepStrictEqual(backend.map(({ problem }) => problem.title).sort(), made.map(({ title }) => title).sort());
    for(const { problem, solutions } of backend) {
        const source = made.find(({ title }) => title === problem.title);
        await new Problem(problem).validate();
        assert.deepStrictEqual(Object.keys(solutions), ['JAVASCRIPT', 'TYPESCRIPT', 'PYTHON'], problem.title);
        assert.strictEqual(solutions.PYTHON, source.py, `${problem.title}: run build.js again`);
        assert.deepStrictEqual(problem.testCases.map(({ input }) => input), source.tests, `${problem.title}: run build.js again`);
        assert.strictEqual(problem.testCases.filter(({ isSample }) => isSample).length, 2, problem.title);
        assert.ok(problem.tags.includes('Backend'), problem.title); // or they would be in interviews about algorithms
    }
});

const problem = test => `=== A Title | easy | HTTP\nText\n--- notes\nWhy\n--- js\na\n--- py\nb\n${`--- test\n${test}\n`.repeat(4)}`;

test('signatures in tests are worked out', () => {
    // From RFC 4231, test case 2, and the first example of jwt.io
    const [{ tests }] = parse(problem('GET / | X: HMAC<Jefe;what do ya want for nothing?>; Y: JWT<{"alg":"HS256","typ":"JWT"};{"sub":"1234567890","name":"John Doe","iat":1516239022};secret>'));
    assert.match(tests[0], /^GET \/ \| X: 5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843; Y: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ\.[\w-]{43}$/);
});

test('a problem that lacks something is refused', () => {
    assert.throws(() => parse(problem('GET /').replace('--- notes\nWhy\n', '')), /something is missing/);
    assert.throws(() => parse(`${problem('GET /')}--- tests\nGET /`), /no part named "tests"/);
});
