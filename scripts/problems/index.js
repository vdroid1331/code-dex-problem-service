// The problems that `npm run seed` adds. The driver code comes from the same generator as for
// imported problems, except in maximumSubarray.js, which shows it written by hand.
//
// stubs      what the user starts with, in each language
// checker    how answers are compared, if not as text
// limits     { timeMs, memoryMb }, if not the usual ones
// tests      [arguments, answer]. The first SAMPLES are shown to users
// solutions  correct programs, those in javascript.js included. `npm run seed:check` submits them, and the admin panel runs them
const { drivers } = require('../../src/drivers');
const { PLACEHOLDER } = require('../../src/drivers/common');
const { parseSignature, toTypeName } = require('../../src/drivers/signature');
const slugify = require('../../src/utils/slugify');
const languages = require('../leetcode/languages');
const { toStdin, toStdout } = require('../leetcode/literals');
const definitions = require('./definitions');
const javascript = require('./javascript');
const maximumSubarray = require('./maximumSubarray');

const SAMPLES = 2;

/** JavaScript and TypeScript look nearly the same, so they are all made here. */
function addJavaScript({ problem, solutions }, signature) {
    const body = javascript[problem.slug].trim().split('\n').map(line => line && `    ${line}`).join('\n');
    const added = ['JAVASCRIPT', 'TYPESCRIPT'].map(language => ({
        language, userSnippet: drivers[language].stub(signature), ...drivers[language].driver(signature, false)
    }));
    return {
        problem: {
            ...problem,
            // The admin panel makes the code of more languages from this
            signature: {
                name: signature.name, returns: toTypeName(signature.returns), sortAnswer: false,
                params: signature.params.map(({ name, type }) => ({ name, type: toTypeName(type) }))
            },
            codeStubs: [...problem.codeStubs, ...added]
        },
        solutions: { ...solutions, ...Object.fromEntries(added.map(({ language, userSnippet }) => [language, userSnippet.replace(`    ${PLACEHOLDER}`, () => body)])) }
    };
}

function build({ title, tags, difficulty, description, editorial, checker, limits, stubs, tests, solutions }) {
    const signature = parseSignature(stubs.CPP, stubs.JAVA);
    return addJavaScript({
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
    }, signature);
}

const { solutions, ...problem } = maximumSubarray;
const stubOf = language => problem.codeStubs.find(stub => stub.language === language).userSnippet;

module.exports = [addJavaScript({ problem, solutions }, parseSignature(stubOf('CPP'), stubOf('JAVA'))), ...definitions.map(build)];
