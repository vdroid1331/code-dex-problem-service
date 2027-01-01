// Makes problems.json from source/*.md. The Python solution says what is right, and the one in Java has to agree.
// Needs python3 and a JDK. Usage: node scripts/design/build.js [part of a name]
// With a name, it only checks those problems and writes nothing.
const { execFile } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const { toStdin } = require('../leetcode/literals');
const { callsOf, Random } = require('../leetcode/classics/random');
const exercism = require('./exercism.json');
const { readSources, toStubs, typesOf } = require('./format');

/** Problems come first, and then the patterns. */
const FIRST_NUMBERS = { 'Low-Level Design': 17001, 'Design Patterns': 17101 };
const AT_ONCE = Math.max(2, os.availableParallelism() - 2);
const TIMEOUT_MS = 20000;

const run = (file, args, { cwd, input } = {}) => new Promise((resolve, reject) => {
    const child = execFile(file, args, { cwd, timeout: TIMEOUT_MS, maxBuffer: 2 ** 26 }, (error, stdout, stderr) => error ? reject(new Error((stderr || error.message).slice(0, 2000))) : resolve(stdout.trim()));
    child.stdin.end(input);
});

const join = (stubs, language, code) => {
    const { startSnippet, endSnippet } = stubs.find(stub => stub.language === language);
    return [startSnippet, code, endSnippet].join('\n\n');
};

/** A table of the calls of a sample, and what they return. */
function toExample(args, calls, output, init, i) {
    const names = init.split(', ').filter(Boolean).map(param => param.split(' ')[1]);
    const made = names.length > 0 ? `Made with ${names.map((name, j) => `\`${name} = ${JSON.stringify(args[j])}\``).join(', ')}.\n\n` : '';
    const rows = JSON.parse(output).map((value, j) => `| \`${calls[j]}\` | ${value === null ? '' : `\`${JSON.stringify(value)}\``} |`);
    return `**Example ${i + 1}**\n\n${made}| Call | Returns |\n|---|---|\n${rows.join('\n')}`;
}

const FORMAT = '**Input and output:** The input has the arguments of the constructor, then the number of calls, and then one call per line. The output has what each call returned, and `null` for those that return nothing. Names and texts have no spaces.';
const HINT = 'Tests only see what your methods return, so any code that works is accepted. But this is about design: write the classes that you would show to a colleague. Then compare them with ours, and tick the checklist, under Editorial.';

async function build(source, number, folder) {
    const { title, slug, difficulty, tags, className, init, calls, statement, samples, checklist, design, tests, solutions } = source;
    const stubs = toStubs(source);
    const types = typesOf(init);
    const hidden = new Function('r', 'callsOf', 'exercism', tests)(new Random(slug), callsOf, exercism);
    const all = [...samples, ...hidden];
    for(const [args, list] of all) {
        if(args.length !== types.length) throw new Error('wrong number of arguments for the constructor');
        for(const call of list) {
            const [name, ...given] = call.split(' ');
            const method = calls.find(text => text.startsWith(`${name}(`));
            if(!method || given.some(text => !text) || given.length !== method.match(/\((.*)\)/)[1].split(', ').filter(Boolean).length) throw new Error(`wrong call "${call}"`);
        }
    }
    if(calls.some(text => /^(create|free)\(/.test(text))) throw new Error('C has functions of its own for "create" and "free"');
    if(/^```mermaid\n(?:(?!```)[\s\S])*~~/m.test(`${statement}\n${design}`)) throw new Error('Mermaid can\'t draw a type in a type in a type');
    const inputs = all.map(([args, list]) => [...args, list].map((value, i) => toStdin(value, types[i] ?? ['string'])).join('\n'));

    const dir = path.join(folder, slug);
    fs.mkdirSync(dir);
    fs.writeFileSync(path.join(dir, 'main.py'), join(stubs, 'PYTHON', solutions.PYTHON));
    fs.writeFileSync(path.join(dir, 'Main.java'), join(stubs, 'JAVA', solutions.JAVA));
    await run('javac', ['-nowarn', 'Main.java'], { cwd: dir });
    const testCases = [];
    for(const [i, input] of inputs.entries()) {
        const [python, java] = await Promise.all([run('python3', ['main.py'], { cwd: dir, input }), run('java', ['-Xmx256m', 'Main'], { cwd: dir, input })]);
        if(python !== java) {
            const [a, b] = [python, java].map(text => JSON.parse(text));
            const at = a.findIndex((value, j) => JSON.stringify(value) !== JSON.stringify(b[j]));
            throw new Error(`test ${i + 1}, call ${at + 1}: "${all[i][1].slice(Math.max(0, at - 6), at + 1).join('; ')}" returns ${JSON.stringify(a[at])} in Python and ${JSON.stringify(b[at])} in Java`);
        }
        // What others say that is right, for some calls
        for(const [at, value] of (all[i][2] ?? []).entries()) {
            if(value !== undefined && JSON.stringify(JSON.parse(python)[at]) !== JSON.stringify(value)) throw new Error(`test ${i + 1}, call ${at + 1}: "${all[i][1][at]}" should return ${JSON.stringify(value)}, and not ${JSON.stringify(JSON.parse(python)[at])}`);
        }
        testCases.push({ input, output: python, isSample: i < samples.length });
    }
    const unused = calls.map(text => text.split('(')[0]).filter(name => !hidden.some(([, list]) => list.some(call => call.split(' ')[0] === name)));
    if(unused.length > 0) throw new Error(`no hidden test calls ${unused}`);
    const dull = calls.filter(text => !text.endsWith(' void')).map(text => text.split('(')[0]).filter(name => {
        const answers = new Set(testCases.flatMap(({ output }, i) => JSON.parse(output).filter((_, j) => all[i][1][j].split(' ')[0] === name).map(value => JSON.stringify(value))));
        return answers.size < 2;
    });
    if(dull.length > 0) throw new Error(`always the same answer from ${dull}`);

    const examples = samples.map(([args, list], i) => toExample(args, list, testCases[i].output, init, i));
    return {
        title, slug, number, difficulty, tags: [source.topic, ...tags],
        description: [statement, ...examples, FORMAT, HINT].join('\n\n'),
        editorial: `${design}\n\n## In Java\n\n\`\`\`java\n${solutions.JAVA}\n\`\`\``,
        checklist, className, init, calls, testCases, solutions
    };
}

async function main([only]) {
    const sources = readSources();
    const waiting = sources.map(source => [source, FIRST_NUMBERS[source.topic] + sources.filter(({ topic }) => topic === source.topic).indexOf(source)]).filter(([{ slug }]) => !only || slug.includes(only));
    const [count, results, failed] = [waiting.length, [], []];
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'design-'));
    try {
        await Promise.all(Array.from({ length: Math.ceil(AT_ONCE / 2) }, async () => {
            while(waiting.length > 0) {
                const [source, number] = waiting.shift();
                try {
                    results.push(await build(source, number, folder));
                } catch(error) {
                    failed.push(source.slug);
                    console.log(`FAIL ${source.title}: ${error.message}`);
                }
            }
        }));
    } finally {
        fs.rmSync(folder, { recursive: true });
    }
    console.log(`${results.length} of ${count} problems are right, with ${results.reduce((sum, { testCases }) => sum + testCases.length, 0)} tests`);
    if(failed.length > 0) process.exitCode = 1;
    else if(!only) fs.writeFileSync(path.join(__dirname, 'problems.json'), `${JSON.stringify(results.sort((a, b) => a.number - b.number), null, 1)}\n`);
}

main(process.argv.slice(2));
