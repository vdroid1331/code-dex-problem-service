const test = require('node:test');
const assert = require('node:assert');
const { execFileSync, spawnSync } = require('node:child_process');

const { METHOD_LANGUAGES } = require('codedex-shared/contracts');

const { toStdin } = require('../../scripts/leetcode/literals');
const { findSignature, generateCode, toGeneratorProgram } = require('.');
const { fromTypeName } = require('./signature');

const signatureOf = (type, sortAnswer = false) => ({ name: 'echo', params: [{ name: 'k', type: 'int' }, { name: 'value', type }], returns: type, sortAnswer });

/** What a method that returns its argument prints, in JavaScript. */
function echo(type, value, sortAnswer) {
    const { startSnippet, userSnippet, endSnippet } = generateCode(signatureOf(type, sortAnswer)).find(({ language }) => language === 'JAVASCRIPT');
    const code = [startSnippet, userSnippet.replace('// Write your code here', 'return value;'), endSnippet].join('\n\n');
    return execFileSync(process.execPath, ['--eval', code], { input: `3\n${toStdin(value, fromTypeName(type))}`, encoding: 'utf8' }).trimEnd();
}

test('the code around a solution reads and prints every kind of value', () => {
    assert.strictEqual(echo('long', 9007199254740993n), '9007199254740993');
    assert.strictEqual(echo('string', 'a "b"'), 'a "b"');
    assert.strictEqual(echo('string[]', ['a "b"', '']), '["a \\"b\\"",""]');
    assert.strictEqual(echo('int[][]', [[1, 2], [], [3]]), '[[1,2],[],[3]]');
    assert.strictEqual(echo('bool[]', [true, false]), '[true,false]');
    assert.strictEqual(echo('ListNode[]', [[1, 2], [], [3]]), '[[1,2],[],[3]]');
    assert.strictEqual(echo('TreeNode', [5, 2, 8, null, 3]), '[5,2,8,null,3]');
    assert.strictEqual(echo('TreeNode', []), '[]');
    assert.strictEqual(echo('int[]', [10, 9, -1], true), '[-1,9,10]');
});

test('signatures are found in generated code, but not in other code', () => {
    const signature = signatureOf('string[][]');
    const code = generateCode(signature);
    assert.deepStrictEqual(code.map(({ language }) => language), METHOD_LANGUAGES);
    assert.deepStrictEqual(findSignature(code), signature);
    assert.deepStrictEqual(findSignature(generateCode(signatureOf('int[]', true))), signatureOf('int[]', true));
    assert.strictEqual(findSignature(code.map(stub => ({ ...stub, endSnippet: 'int main() {}' }))), undefined);
    assert.strictEqual(findSignature([]), undefined);
});

/** What one generator prints, or why it failed. Only runs the code of these tests, because this is no sandbox. */
function generate(types, code, number = 0) {
    const signature = types && { params: types.map(type => ({ name: 'x', type })) };
    const { status, stdout, stderr } = spawnSync('python3', ['-I', '-c', toGeneratorProgram(signature, Array(number + 1).fill(code))], { input: `${number}\n`, encoding: 'utf8' });
    return status === 0 ? stdout.replace(/\n$/, '') : `failed: ${stderr.trim()}`;
}

test('generators write the same format that the drivers read', () => {
    const values = {
        long: 9007199254740993n, double: 1.5, bool: true, char: 'x', string: 'a "b"', 'int[]': [1n, 2n], 'string[]': ['a b', ''],
        'int[][]': [[1n, 2n], [], [3n]], 'ListNode[]': [[1n], []], TreeNode: [5n, 2n, 8n, null, 3n]
    };
    const toPython = value => Array.isArray(value) ? `[${value.map(toPython).join(', ')}]`
        : value === null ? 'None' : value === true ? 'True' : typeof value === 'string' ? JSON.stringify(value) : String(value);
    const types = Object.keys(values);
    assert.strictEqual(
        generate(types, `print("ignored")\ntest(${Object.values(values).map(toPython).join(', ')})`),
        types.map(type => toStdin(values[type], fromTypeName(type))).join('\n')
    );
    assert.strictEqual(generate(['int[]', 'string[]'], 'test([], [])'), '0\n\n0');
    assert.strictEqual(generate(['TreeNode'], 'test([1, None, 2, None, None])'), '3\n1 null 2');
});

test('without a signature, generators print the input', () => {
    assert.strictEqual(generate(undefined, 'n = 3\nprint(n)\nprint(*range(n))'), '3\n0 1 2');
});

test('random generators make the same input every time, and each another one', () => {
    const code = 'test(random.randint(0, 10 ** 9))';
    assert.strictEqual(generate(['int'], code), generate(['int'], code));
    assert.notStrictEqual(generate(['int'], code), generate(['int'], code, 1));
});

test('generators can not make what a solution can not read', () => {
    for(const [type, value] of [['int', '2 ** 31'], ['int', '1.5'], ['int', 'True'], ['string', '"a\\nb"'], ['string', '" a"'], ['char', '"ab"'], ['int[]', '"12"'],
        ['TreeNode', '[None, 1]'], ['TreeNode', '[1, None, None, 2]'], ['int[][]', '[1]'], ['double', 'math.inf']]) {
        assert.match(generate([type], `test(${value})`), /^failed: ValueError: .* is not a valid/, `${type} ${value}`);
    }
    assert.match(generate(['int'], 'pass'), /has to be called once, not 0 times/);
    assert.match(generate(['int'], 'test(1, 2)'), /needs 1 arguments, but got 2/);
    assert.match(generate(['int'], 'def'), /SyntaxError/);
    assert.match(generate(['int'], 'exit()'), /failed/);
});
