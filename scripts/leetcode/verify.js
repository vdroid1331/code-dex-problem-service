// Runs known solutions against converted problems, in the evaluator's Docker images. A test that
// right solutions disagree on is dropped, because it has several right answers or a broken input.
// Usage: node verify.js <downloads folder> <converted file> <output file> [number of problems]
const { execFileSync, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const { stripTypeScriptTypes } = require('module');

const { signatureSchema } = require('codedex-shared/contracts');

const { toTypeName } = require('../../src/drivers/signature');
const { pickTests } = require('./convert');
const languages = require('./languages');

const MAX_HIDDEN_TESTS = 25;
const MIN_HIDDEN_TESTS = 3;
const MIN_PASSED = 0.8; // a solution that fails more tests than this is itself wrong
const MAX_DOUBT = 1 / 3; // of all solutions that pass the examples, for tests that many of them fail
const MAX_ECHOES = 1500; // of each type

const encode = text => Buffer.from(text).toString('base64');
const normalize = text => text.split('\n').map(line => line.trimEnd()).join('\n').trimEnd();

/** Returns every known solution of a problem in a language: from LeetCodeDataset, walkccc and doocs. */
function loadSolutions(folder) {
    const python = new Map(['train.jsonl', 'test.jsonl'].flatMap(file =>
        fs.readFileSync(path.join(folder, file), 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line)))
        .map(item => [item.task_id, item.completion]));
    const byNumber = root => new Map(fs.readdirSync(root).filter(name => /^\d+\./.test(name)).map(name => [parseInt(name), path.join(root, name)]));
    const walkccc = byNumber(path.join(folder, 'walkccc', 'solutions'));
    const doocsRoot = path.join(folder, 'doocs', 'solution');
    const doocs = new Map(fs.readdirSync(doocsRoot).filter(name => /^\d+-\d+$/.test(name)).flatMap(name => [...byNumber(path.join(doocsRoot, name))]));
    const read = (dir, pattern) => dir ? fs.readdirSync(dir).filter(name => pattern.test(name)).map(name => fs.readFileSync(path.join(dir, name), 'utf8')) : [];

    return (problem, language) => {
        const { solutionExtension: extension } = languages[language];
        const found = [
            ...read(walkccc.get(problem.number), new RegExp(`^${problem.number}(-\\d+)?\\.${extension}$`)),
            ...read(doocs.get(problem.number), new RegExp(`^Solution\\d*\\.${extension}$`))
        ];
        if(language === 'PYTHON' && python.has(problem.slug)) found.push(python.get(problem.slug));
        // TypeScript without its types is JavaScript
        if(language === 'JAVASCRIPT') found.push(...read(doocs.get(problem.number), /^Solution\d*\.ts$/).flatMap(withoutTypes));
        return [...new Set(found)];
    };
}

function withoutTypes(code) {
    // Newer versions of Node only have "strip", which can't handle enums
    for(const mode of ['transform', 'strip']) {
        try {
            return [stripTypeScriptTypes(code, { mode })];
        } catch { /* tries the next one */ }
    }
    return [];
}

/** Returns { name: [result per test] }. The solutions are downloaded code, so the container is locked down. */
function runContainer({ image, runner, needsGo }, jobs) {
    const go = needsGo && execFileSync('docker', ['images', '--format', '{{.Repository}}:{{.Tag}}', 'codedex-go'], { encoding: 'utf8' }).split('\n')[0];
    return new Promise((resolve, reject) => {
        const docker = spawn('docker', [
            'run', '--rm', '-i', '--network', 'none', '--read-only', '--tmpfs', '/tmp:exec,size=1g', '--memory', '2g', '--pids-limit', '512',
            '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges', '--user', '1000:1000',
            ...(go ? ['--mount', `type=image,source=${go},target=/usr/local/go,image-subpath=usr/local/go`] : []),
            '-v', `${path.join(__dirname, 'runners')}:/runners:ro`, image, ...runner
        ], { stdio: ['pipe', 'pipe', 'inherit'] });
        const results = {};
        let rest = '';
        docker.stdout.setEncoding('utf8').on('data', chunk => {
            const lines = (rest + chunk).split('\n');
            rest = lines.pop();
            for(const line of lines) {
                const [name, ...fields] = line.split('\t');
                results[name] = fields.map(field => Buffer.from(field, 'base64').toString());
            }
        });
        docker.on('error', reject);
        docker.on('close', () => resolve(results));
        docker.stdin.on('error', () => {});
        docker.stdin.end(jobs.map(job => `${job}\n`).join(''));
    });
}

/** Starts again for the jobs that are left if a container stops early. */
async function runJobs(language, jobs, label) {
    const results = {};
    let left = jobs;
    while(left.length > 0) {
        const found = await runContainer(language, left);
        Object.assign(results, found);
        const next = left.filter(job => !Object.hasOwn(found, nameOf(job)));
        // Then the first one is what stops it
        if(next.length === left.length) results[nameOf(next.shift())] = [];
        if(next.length > 0) console.log(`${label}: ${jobs.length - next.length}/${jobs.length}`);
        left = next;
    }
    return results;
}

const nameOf = job => job.slice(0, job.indexOf('\t'));
const toJob = (name, { startSnippet, endSnippet }, code, inputs) => [name, encode([startSnippet, code, endSnippet].join('\n\n')), ...inputs.map(encode)].join('\t');

async function runAll(language, jobs) {
    const { shards } = languages[language];
    const parts = await Promise.all(Array.from({ length: shards }, (_, shard) => {
        const own = jobs.filter((_, i) => i % shards === shard);
        return runJobs(languages[language], own, `${language} ${shard + 1}`);
    }));
    return Object.assign({}, ...parts);
}

/** Returns { slug: [outputs of each solution] }, without those that couldn't be run. */
async function runSolutions(language, problems, solutionsOf) {
    const { prepareSolution = code => code } = languages[language];
    const jobs = problems.flatMap(problem => solutionsOf(problem, language).map((code, i) =>
        toJob(`${problem.slug}#${i}`, stubOf(problem, language), prepareSolution(code), problem.testCases.map(test => test.input))));
    const results = {};
    for(const [name, outputs] of Object.entries(await runAll(language, jobs))) if(outputs.length > 0) (results[name.split('#')[0]] ??= []).push(outputs);
    return results;
}

const stubOf = (problem, language) => problem.codeStubs.find(stub => stub.language === language);

/** Where the user's code goes in what they start with. */
const TO_WRITE = /(?:\/\/|#) Write your code here(?:\n +pass)?/;

/**
 * Checks the code around solutions without knowing any: a method that returns its argument has to
 * print each value of the tests, and one with another argument after it still has to find that.
 * Then it only depends on the types of a problem whether solutions can be judged, and on its names
 * whether what users start with compiles. Returns the slugs of problems where all of it works.
 */
async function checkDrivers(language, problems) {
    const { driver, stub, echo = ['return value;', 'return value;', 'return value;'] } = languages[language];
    const depthOf = type => Array.isArray(type) ? 1 + depthOf(type[0]) : 0;
    const echoes = {};
    for(const [type, input, output] of problems.flatMap(problem => problem.testCases.flatMap(test => test.echoes))) {
        const values = echoes[JSON.stringify(type)] ??= new Map();
        if(values.size < MAX_ECHOES) values.set(input, output);
    }
    const known = Object.keys(echoes).filter(type => signatureSchema.safeParse(namesOf({ name: 'echo', params: [{ name: 'value', type: JSON.parse(type) }], returns: JSON.parse(type) })).success);
    const jobs = known.flatMap(name => {
        const type = JSON.parse(name);
        const inputs = [...echoes[name].keys()];
        const same = { name: 'echo', params: [{ name: 'value', type }], returns: type };
        const next = { name: 'echo', params: [{ name: 'first', type }, { name: 'value', type: 'int' }], returns: 'int' };
        return [
            toJob(`same ${name}`, driver(same, false), stub(same).replace(TO_WRITE, echo[depthOf(type)]), inputs),
            toJob(`next ${name}`, driver(next, false), stub(next).replace(TO_WRITE, 'return value;'), inputs.map(input => `${input}\n7`))
        ];
    });
    const nothing = { C: 'return 0;', CPP: 'return {};', JAVA: 'throw new RuntimeException();', GO: 'panic(0)', PYTHON: 'return None' }[language] ?? 'return null;';
    jobs.push(...problems.map(problem => toJob(problem.slug, stubOf(problem, language), stubOf(problem, language).userSnippet.replace(TO_WRITE, nothing), [problem.testCases[0].input])));

    const results = await runAll(language, jobs);
    const right = new Set(known.filter(name => {
        const wanted = [...echoes[name].values()];
        const same = results[`same ${name}`] ?? [];
        const next = results[`next ${name}`] ?? [];
        // 5.0 is the same as 5, and some languages print fewer digits
        const isSame = (output, expected) => isRight(output, expected) || (name.includes('double') && output?.startsWith('=') && areClose(output.slice(1), expected));
        const wrong = wanted.findIndex((output, i) => !isSame(same[i], output) || !isRight(next[i], '7'));
        if(wrong !== -1) console.log(`${language} can't handle ${name}: ${JSON.stringify([[...echoes[name].keys()][wrong], wanted[wrong], same[wrong], next[wrong]]).slice(0, 400)}`);
        return wrong === -1;
    }));
    return new Set(problems.filter(({ slug, signature }) =>
        results[slug]?.[0] && !results[slug][0].startsWith('!compile') && [signature.returns, ...signature.params.map(({ type }) => type)].every(type => right.has(JSON.stringify(type)))
    ).map(({ slug }) => slug));
}

const namesOf = ({ name, params, returns, sortAnswer }) => ({ name, params: params.map(({ name, type }) => ({ name, type: toTypeName(type) })), returns: toTypeName(returns), sortAnswer });

const isRight = (output, expected) => output?.startsWith('=') && normalize(output.slice(1)) === normalize(expected);
const areClose = (text, expected) => {
    const [a, b] = [text, expected].map(value => value.split(/([[\],\s]+)/).map(item => item.trim()).filter(Boolean));
    return a.length === b.length && a.every((item, i) => item === b[i] || (item !== '' && b[i] !== '' && Math.abs(item - b[i]) <= 1e-5 * Math.max(1, Math.abs(b[i]))));
};
/** Too slow, or too deep a recursion for the default stack: that says nothing about the test. */
const gaveUp = output => /^!(timeout|RecursionError|MemoryError|java\.lang\.(StackOverflow|OutOfMemory)Error|exit -(9|11)$)/.test(output);

/**
 * Returns the problem with only its good tests and working languages, or the reason to leave it out.
 * solutions: [{ language, outputs }], where an output is "=" and what was printed, or "!" and an error.
 * checked: languages in which the code around solutions works, for those without a right solution.
 */
function check(problem, solutions, checked = [], allLanguages = languages) {
    const { testCases } = problem;
    const disagrees = (output, test) => !isRight(output, test.output) && !gaveUp(output);
    const plausible = solutions.filter(({ outputs }) => testCases.every((test, i) => !test.isSample || isRight(outputs[i], test.output)));
    const right = plausible.filter(({ outputs }) => {
        const finished = testCases.map((test, i) => [test, outputs[i]]).filter(([, output]) => !gaveUp(output));
        const passed = finished.filter(([test, output]) => isRight(output, test.output));
        return passed.length >= finished.length * MIN_PASSED;
    });
    const has = language => right.some(solution => solution.language === language);
    const missing = Object.keys(allLanguages).find(language => allLanguages[language].required && !has(language));
    if(missing) return `no right ${missing} solution`;

    const voters = right.filter(({ language }) => allLanguages[language].canVote);
    const isAgreed = (test, i) => !voters.some(({ outputs }) => disagrees(outputs[i], test))
        && plausible.filter(({ outputs }) => disagrees(outputs[i], test)).length < plausible.length * MAX_DOUBT;
    // Otherwise nobody could pass it in that language
    const isFeasible = (test, i) => Object.keys(allLanguages).every(language => !allLanguages[language].required
        || right.some(solution => solution.language === language && isRight(solution.outputs[i], test.output)));
    const agreed = new Set(testCases.filter((test, i) => isAgreed(test, i) && isFeasible(test, i)));
    if(testCases.some(test => test.isSample && !agreed.has(test))) return 'an example fails';
    const hidden = pickTests(testCases.filter(test => !test.isSample && agreed.has(test)), MAX_HIDDEN_TESTS);
    if(hidden.length < MIN_HIDDEN_TESTS) return 'too few tests left';

    const kept = [...testCases.filter(test => test.isSample), ...hidden];
    const passesAll = language => right.some(solution => solution.language === language && kept.every(test => isRight(solution.outputs[testCases.indexOf(test)], test.output)));
    return { ...problem, testCases: kept, codeStubs: problem.codeStubs.filter(({ language }) => allLanguages[language].required || passesAll(language) || checked.includes(language)) };
}

async function main([folder, convertedFile, outputFile, limit]) {
    const problems = JSON.parse(fs.readFileSync(convertedFile, 'utf8')).slice(0, limit ? Number(limit) : undefined);
    const solutionsOf = loadSolutions(folder);
    const solutions = {};
    const checked = {};
    const run = async language => {
        // To try another rule without running everything again
        const file = `${outputFile}.${language}`;
        const found = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {
            solutions: await runSolutions(language, problems, solutionsOf),
            checked: languages[language].required ? [] : [...await checkDrivers(language, problems)]
        };
        fs.writeFileSync(file, JSON.stringify(found));
        for(const [slug, all] of Object.entries(found.solutions)) (solutions[slug] ??= []).push(...all.map(outputs => ({ language, outputs })));
        for(const slug of found.checked) (checked[slug] ??= []).push(language);
        console.log(`${language} is done`);
    };
    // Those with a compiler need more memory, so not all at once
    await Promise.all(['PYTHON', 'JAVASCRIPT', 'TYPESCRIPT', 'C'].map(run));
    await Promise.all(['JAVA', 'GO'].map(run));
    await run('CPP');

    const kept = [];
    const removed = {};
    for(const problem of problems) {
        const result = check(problem, solutions[problem.slug] ?? [], checked[problem.slug]);
        if(typeof result === 'string') (removed[result] ??= []).push(problem.slug);
        else {
            const testCases = result.testCases.map(({ input, output, isSample }) => ({ input, output, isSample }));
            kept.push({ ...result, signature: undefined, testCases });
        }
    }
    fs.mkdirSync(path.dirname(path.resolve(outputFile)), { recursive: true });
    fs.writeFileSync(outputFile, JSON.stringify(kept, null, 1));

    console.log(`Kept ${kept.length} of ${problems.length} problems, with ${kept.reduce((sum, problem) => sum + problem.testCases.length, 0)} tests`);
    for(const language of Object.keys(languages)) console.log(`${language}: ${kept.filter(problem => stubOf(problem, language)).length}`);
    for(const [reason, slugs] of Object.entries(removed)) console.log(`Removed ${slugs.length}: ${reason} (${slugs.slice(0, 8).join(', ')})`);
}

if(require.main === module) {
    main(process.argv.slice(2)).catch(error => {
        console.error(error);
        process.exit(1);
    });
}

const prepare = (language, code) => (languages[language].prepareSolution ?? (code => code))(code);

module.exports = { check, checkDrivers, normalize, prepare, runAll, toJob, withoutTypes };
