const { MAX_TESTS, MAX_TESTS_BYTES } = require('codedex-shared/contracts');
const { BadRequestError } = require('codedex-shared/server');
const { unzipSync } = require('fflate');

const FILE = /^(.*)\.(in|out|ans)$/i;
/** macOS adds these */
const isJunk = name => name.startsWith('__MACOSX/') || name.split('/').pop().startsWith('.');

const natural = new Intl.Collator('en', { numeric: true });

/**
 * Reads tests from a ZIP: 1.in with 1.out or 1.ans, in the order of their names. Those with
 * "sample" in their name, or in a folder with that name, are samples.
 */
function readTestZip(buffer) {
    let bytes = 0;
    let files;
    try {
        files = unzipSync(new Uint8Array(buffer), {
            filter: ({ name, originalSize }) => {
                if(name.endsWith('/') || isJunk(name) || !FILE.test(name)) return false;
                bytes += originalSize; // checked before anything is unpacked
                if(bytes > MAX_TESTS_BYTES) throw new BadRequestError(`The tests are larger than ${MAX_TESTS_BYTES / 1024 / 1024} MB`);
                return true;
            }
        });
    } catch(error) {
        if(error instanceof BadRequestError) throw error;
        throw new BadRequestError('This is not a ZIP file, or it is damaged');
    }

    const tests = new Map();
    for(const [name, data] of Object.entries(files)) {
        const [, test, extension] = name.match(FILE);
        const part = extension.toLowerCase() === 'in' ? 'input' : 'output';
        const entry = tests.get(test) ?? {};
        if(part in entry) throw new BadRequestError(`${test} has two outputs`);
        entry[part] = toText(name, data);
        tests.set(test, entry);
    }
    if(tests.size === 0) throw new BadRequestError('There are no tests in this file. Name them 1.in and 1.out, 2.in and 2.out, and so on.');
    if(tests.size > MAX_TESTS) throw new BadRequestError(`There can be at most ${MAX_TESTS} tests`);

    return [...tests].sort(([a], [b]) => natural.compare(a, b)).map(([name, { input, output }]) => {
        if(input === undefined) throw new BadRequestError(`${name}.in is missing`);
        // Without an output, it can be generated from a solution
        return { input, output: output ?? '', isSample: /sample/i.test(name) };
    });
}

function toText(name, data) {
    try {
        return new TextDecoder('utf-8', { fatal: true }).decode(data).replaceAll('\r\n', '\n').replace(/\n$/, '');
    } catch {
        throw new BadRequestError(`${name} is not a text file`);
    }
}

module.exports = readTestZip;
