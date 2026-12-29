// The problems that `npm run seed` adds. The driver code comes from the same generator as for
// imported problems, except in maximumSubarray.js, which shows it written by hand.
//
// stubs      what the user starts with, in each language
// checker    how answers are compared, if not as text
// limits     { timeMs, memoryMb }, if not the usual ones
// tests      [arguments, answer]. The first SAMPLES are shown to users
// solutions  correct programs. `npm run seed:check` submits them, and the admin panel runs them
const languages = require('../leetcode/languages');
const { toStdin, toStdout } = require('../leetcode/literals');
const { parseSignature } = require('../leetcode/signature');
const slugify = require('../../src/utils/slugify');
const definitions = require('./definitions');
const maximumSubarray = require('./maximumSubarray');

const SAMPLES = 2;

function build({ title, tags, difficulty, description, editorial, checker, limits, stubs, tests, solutions }) {
    const signature = parseSignature(stubs.CPP, stubs.JAVA);
    return {
        problem: {
            title,
            slug: slugify(title),
            tags,
            difficulty,
            description,
            editorial,
            checker,
            limits,
            testCases: tests.map(([args, answer], i) => ({
                input: args.map((value, j) => toStdin(value, signature.params[j].type)).join('\n'),
                output: toStdout(answer),
                isSample: i < SAMPLES
            })),
            codeStubs: Object.entries(stubs).map(([language, stub]) => ({
                language,
                userSnippet: languages[language].addPlaceholder(stub),
                ...languages[language].driver(signature, false)
            }))
        },
        solutions
    };
}

const { solutions, ...problem } = maximumSubarray;

module.exports = [{ problem, solutions }, ...definitions.map(build)];
