// Runs known solutions in every language against converted problems, in the
// evaluator's Docker images, and keeps only what every language agrees on.
// Usage: node verify.js <downloads folder> <converted file> <output file> [number of problems]
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const languages = require('./languages');

const MIN_HIDDEN_TESTS = 5;
const MAX_DROPPED = 0.2; // more than this and the problem itself is suspect

const encode = text => Buffer.from(text).toString('base64');
const normalize = text => text.split('\n').map(line => line.trimEnd()).join('\n').trimEnd();

function loadSolutions(folder) {
    const python = new Map(['train.jsonl', 'test.jsonl'].flatMap(file =>
        fs.readFileSync(path.join(folder, file), 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line)))
        .map(item => [item.task_id, item.completion]));
    const root = path.join(folder, 'walkccc', 'solutions');
    const folders = new Map(fs.readdirSync(root).map(name => [parseInt(name), path.join(root, name)]));

    return (problem, language) => {
        if(language === 'PYTHON') return python.get(problem.slug);
        const file = path.join(folders.get(problem.number) ?? '', `${problem.number}.${languages[language].solutionExtension}`);
        return folders.has(problem.number) && fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : undefined;
    };
}

/** Returns { slug: [result per test] }. The solutions are downloaded code, so the container is locked down. */
function runJobs({ image, runner }, jobs, label) {
    return new Promise((resolve, reject) => {
        const docker = spawn('docker', [
            'run', '--rm', '-i', '--network', 'none', '--read-only', '--tmpfs', '/tmp:exec,size=512m', '--memory', '2g', '--pids-limit', '512',
            '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges', '--user', '1000:1000',
            '-v', `${path.join(__dirname, 'runners')}:/runners:ro`, image, ...runner
        ], { stdio: ['pipe', 'pipe', 'inherit'] });
        const results = {};
        let rest = '';
        docker.stdout.setEncoding('utf8').on('data', chunk => {
            const lines = (rest + chunk).split('\n');
            rest = lines.pop();
            for(const line of lines) {
                const [slug, ...fields] = line.split('\t');
                results[slug] = fields.map(field => Buffer.from(field, 'base64').toString());
                const done = Object.keys(results).length;
                if(done % 200 === 0) console.log(`${label}: ${done}/${jobs.length}`);
            }
        });
        docker.on('error', reject);
        docker.on('close', code => {
            if(code !== 0) console.log(`${label} stopped with code ${code} after ${Object.keys(results).length}/${jobs.length}`);
            resolve(results);
        });
        docker.stdin.on('error', () => {});
        docker.stdin.end(jobs.map(job => `${job}\n`).join(''));
    });
}

async function runLanguage(language, problems, solutionOf) {
    const jobs = problems.flatMap(problem => {
        const solution = solutionOf(problem, language);
        if(!solution) return [];
        const stub = problem.codeStubs.find(stub => stub.language === language);
        if(!stub) return [];
        const { startSnippet, endSnippet } = stub;
        const { prepareSolution = code => code } = languages[language];
        const code = [startSnippet, prepareSolution(solution), endSnippet].join('\n\n');
        return [[problem.slug, encode(code), ...problem.testCases.map(test => encode(test.input))].join('\t')];
    });
    const { shards } = languages[language];
    const parts = await Promise.all(Array.from({ length: shards }, (_, shard) =>
        runJobs(languages[language], jobs.filter((_, i) => i % shards === shard), `${language} ${shard + 1}`)));
    return Object.assign({}, ...parts);
}

/** Returns the problem with only its agreed tests, or the reason to leave it out. */
function check(problem, results, allLanguages = languages) {
    const names = Object.keys(allLanguages);
    const required = names.filter(language => allLanguages[language].required);
    for(const language of required) {
        const outputs = results[language][problem.slug];
        if(!outputs) return `no ${language} solution`;
        if(outputs.every(output => output.startsWith('!compile'))) return `${language} solution does not compile`;
    }
    const passes = (language, test) => {
        const output = results[language][problem.slug]?.[problem.testCases.indexOf(test)];
        return output?.startsWith('=') && normalize(output.slice(1)) === normalize(test.output);
    };
    const agreed = problem.testCases.filter(test => required.every(language => passes(language, test)));
    const count = (tests, isSample) => tests.filter(test => test.isSample === isSample).length;
    if(count(agreed, true) < count(problem.testCases, true)) return 'an example fails';
    if(agreed.length < problem.testCases.length * (1 - MAX_DROPPED)) return 'solutions disagree on many tests';
    if(count(agreed, false) < MIN_HIDDEN_TESTS) return 'too few tests left';

    const working = names.filter(language => agreed.every(test => passes(language, test)));
    return { ...problem, testCases: agreed, codeStubs: problem.codeStubs.filter(stub => working.includes(stub.language)) };
}

async function main([folder, convertedFile, outputFile, limit]) {
    const problems = JSON.parse(fs.readFileSync(convertedFile, 'utf8')).slice(0, limit ? Number(limit) : undefined);
    const solutionOf = loadSolutions(folder);
    const results = {};
    await Promise.all(Object.keys(languages).map(async language => {
        results[language] = await runLanguage(language, problems, solutionOf);
    }));
    fs.writeFileSync(path.join(os.tmpdir(), 'codedex-verify-results.json'), JSON.stringify(results));

    const kept = [];
    const removed = {};
    for(const problem of problems) {
        const result = check(problem, results);
        if(typeof result === 'string') (removed[result] ??= []).push(problem.slug);
        else kept.push(result);
    }
    fs.mkdirSync(path.dirname(outputFile), { recursive: true });
    fs.writeFileSync(outputFile, JSON.stringify(kept, null, 1));

    const tests = list => list.reduce((sum, problem) => sum + problem.testCases.length, 0);
    const before = tests(problems.filter(problem => kept.some(other => other.slug === problem.slug)));
    console.log(`Kept ${kept.length} of ${problems.length} problems, with ${tests(kept)} tests (${before - tests(kept)} bad tests dropped)`);
    for(const [reason, slugs] of Object.entries(removed)) console.log(`Removed ${slugs.length}: ${reason} (${slugs.slice(0, 5).join(', ')})`);
}

if(require.main === module) {
    main(process.argv.slice(2)).catch(error => {
        console.error(error);
        process.exit(1);
    });
}

module.exports = { check };
