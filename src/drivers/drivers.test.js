const test = require('node:test');
const assert = require('node:assert');
const { execFileSync } = require('node:child_process');

const { METHOD_LANGUAGES } = require('codedex-shared/contracts');

const { toStdin } = require('../../scripts/leetcode/literals');
const { findSignature, generateCode } = require('.');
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
