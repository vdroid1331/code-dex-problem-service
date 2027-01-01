// There are only solutions in Python and Java. For the other languages, this checks with a simple class that
// what users start with compiles, and that the code around it reads the calls and prints the answers.
// Needs Docker and the images of the evaluator. Usage: node scripts/design/checkDrivers.js
const { LANGUAGES, simpleClass } = require('../leetcode/classics/adapters');
const { toStdin } = require('../leetcode/literals');
const verify = require('../leetcode/verify');
const { readSources, toStubs, typesOf } = require('./format');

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

async function main() {
    const sources = readSources();
    const results = await Promise.all(LANGUAGES.filter(language => !['PYTHON', 'JAVA'].includes(language)).map(language => check(language, sources)));
    if(!results.every(Boolean)) process.exitCode = 1;
}

main();
