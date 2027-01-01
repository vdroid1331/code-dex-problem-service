// The solutions are in Python, and in Java or Kotlin. For the other languages, this checks with a simple class that
// what users start with compiles, and that the code around it reads the calls and prints the answers.
// Needs Docker and the images of the evaluator. Usage: node scripts/design/checkDrivers.js
const { LANGUAGES, parseMethod, simpleClass } = require('../leetcode/classics/adapters');
const { toStdin } = require('../leetcode/literals');
const verify = require('../leetcode/verify');
const { readSources, toStubs, typesOf } = require('./format');
const { simpleKotlin, toKotlin } = require('./kotlin');
const { runKotlin } = require('./runKotlin');

const KOTLIN_AT_ONCE = 4;
const ANSWERS = { int: 7, long: 7, double: 1.5, bool: true, string: 'ab', 'int[]': [1, 2], 'string[]': ['a', 'b'] };
const GIVEN = { int: '3', long: '12345678901', string: 'xyz', char: 'q', 'int[]': '[5,-6]', 'string[]': '[c,de]' };
const nameOf = type => Array.isArray(type) ? `${nameOf(type[0])}[]` : type;

async function check(language, sources) {
    const simple = sources.map(source => simpleClass(language, source));
    const results = await verify.runAll(language, sources.map((source, i) => {
        const types = typesOf(source.init);
        const input = [...source.samples[0][0].map((value, j) => toStdin(value, types[j])), simple[i].calls.length, ...simple[i].calls].join('\n');
        return verify.toJob(source.slug, toStubs(source).find(stub => stub.language === language), simple[i].code, [input]);
    }));
    const failed = sources.filter(({ slug }, i) => (results[slug]?.[0] ?? '').trim() !== `=${simple[i].output}`);
    for(const { slug } of failed) console.log(`FAIL ${language} ${slug}: ${(results[slug]?.[0] ?? '').slice(0, 400)}`);
    console.log(`${language}: ${sources.length - failed.length} of ${sources.length} are right`);
    return failed.length === 0;
}

/** The same in Kotlin, which scripts/leetcode doesn't know. */
async function checkKotlin(sources) {
    const waiting = [...sources];
    let failed = 0;
    await Promise.all(Array.from({ length: KOTLIN_AT_ONCE }, async () => {
        for(let source = waiting.shift(); source; source = waiting.shift()) {
            const methods = source.calls.map(parseMethod);
            const answerOf = m => m.returns === 'void' ? null : ANSWERS[nameOf(m.returns)];
            const code = simpleKotlin(source, Object.fromEntries(methods.map(m => [m.name, answerOf(m)])));
            const calls = methods.map(m => [m.name, ...m.params.map(({ type }) => GIVEN[nameOf(type)])].join(' '));
            const types = typesOf(source.init);
            const input = [...source.samples[0][0].map((value, j) => toStdin(value, types[j])), calls.length, ...calls].join('\n');
            const { startSnippet, endSnippet } = toKotlin(source);
            const [output] = await runKotlin([startSnippet, code, endSnippet].join('\n\n'), [input]).catch(error => [error.message]);
            if(output === JSON.stringify(methods.map(answerOf))) continue;
            failed++;
            console.log(`FAIL KOTLIN ${source.slug}: ${output.slice(0, 400)}`);
        }
    }));
    console.log(`KOTLIN: ${sources.length - failed} of ${sources.length} are right`);
    return failed === 0;
}

async function main() {
    const sources = readSources();
    const results = await Promise.all([checkKotlin(sources), ...LANGUAGES.filter(language => !['PYTHON', 'JAVA'].includes(language)).map(language => check(language, sources))]);
    if(!results.every(Boolean)) process.exitCode = 1;
}

main();
