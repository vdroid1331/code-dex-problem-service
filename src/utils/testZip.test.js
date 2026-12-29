const test = require('node:test');
const assert = require('node:assert');

const { strToU8, zipSync } = require('fflate');

const readTestZip = require('./testZip');

const zip = files => Buffer.from(zipSync(Object.fromEntries(Object.entries(files).map(([name, data]) => [name, typeof data === 'string' ? strToU8(data) : data]))));

test('reads tests in the order of their names', () => {
    const tests = readTestZip(zip({ '10.in': 'c', '10.ans': 'C', '2.in': 'b\r\nb\n', '2.out': 'B\n', 'sample-1.in': 'a', '__MACOSX/._2.in': 'x', 'notes.md': 'x' }));
    assert.deepStrictEqual(tests, [
        { input: 'b\nb', output: 'B', isSample: false },
        { input: 'c', output: 'C', isSample: false },
        { input: 'a', output: '', isSample: true }
    ]);
});

test('refuses files that make no sense', () => {
    const refused = (data, message) => assert.throws(() => readTestZip(data), error => error.statusCode === 400 && message.test(error.message));
    refused(Buffer.from('hello'), /not a ZIP/);
    refused(zip({ 'readme.txt': 'x' }), /no tests/);
    refused(zip({ '1.out': 'x' }), /1\.in is missing/);
    refused(zip({ '1.in': 'x', '1.out': 'x', '1.ans': 'x' }), /two outputs/);
    refused(zip({ '1.in': new Uint8Array([0xff, 0xfe, 0x00]) }), /not a text file/);
    // Small as a ZIP, but not when unpacked
    refused(zip({ '1.in': new Uint8Array(11 * 1024 * 1024).fill(48) }), /larger than 10 MB/);
});
