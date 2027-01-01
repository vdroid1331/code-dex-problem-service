// Makes problems.json from source/*.md. The answers of the tests are what the solution in JavaScript says, and the one in Python has to agree.
// A "trap" is a typical mistake, put into the solution. At least one test has to notice it.
// Needs Docker, and the evaluator has to have been started once, because it makes the images. Usage: node scripts/backend/build.js [part of a title]
const { execFileSync, spawn } = require('node:child_process');
const { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

const slugify = require('../../src/utils/slugify');
const { around, describe, SAMPLES, sources, STUBS } = require('./format');

const TARGET = join(__dirname, 'problems.json');
const FIRST_NUMBER = 17701;
const AT_ONCE = 4;
const LOOP = `cd /work && ls -d */*.$KIND | xargs -P ${AT_ONCE} -I {} sh -c 'for t in $(dirname {})/*.in; do timeout 20 $RUN {} < $t > {}.$(basename $t).out 2> {}.$(basename $t).err || echo "exit $?" >> {}.$(basename $t).out; done'`;

function imageOf(name) {
    const image = execFileSync('docker', ['images', '--filter', `reference=codedex-${name}`, '--format', '{{.Repository}}:{{.Tag}}'], { encoding: 'utf8' }).split('\n')[0];
    if(!image) throw new Error(`There is no image named codedex-${name}. Start the evaluator once, which makes it`);
    return image;
}

const runAll = (folder, image, kind, run) => new Promise((resolve, reject) => {
    const child = spawn('docker', ['run', '--rm', '--network', 'none', '--user', String(process.getuid()), '-e', `KIND=${kind}`, '-e', `RUN=${run}`, '-v', `${folder}:/work`, '--entrypoint', 'sh', image, '-c', LOOP], { stdio: 'inherit' });
    child.on('exit', code => code === 0 ? resolve() : reject(new Error(`${kind} ended with ${code}`)));
});

function applyTrap({ title, js, trap }) {
    const [from, to = ''] = trap.replaceAll('\\n', '\n').split(/ =>(?: |$)/);
    if(!js.includes(from)) throw new Error(`${title}: the trap doesn't fit the solution`);
    return js.replace(from, () => to);
}

async function main([only]) {
    const problems = sources().filter(({ title }) => !only || title.toLowerCase().includes(only.toLowerCase()));
    const folder = mkdtempSync(join(tmpdir(), 'backend-'));
    const failed = [];
    try {
        for(const problem of problems) {
            const inside = name => join(folder, slugify(problem.title), name);
            mkdirSync(inside(''));
            const { js, py } = around(problem);
            const wrap = ({ startSnippet, endSnippet }, code) => [startSnippet, code, endSnippet].join('\n');
            writeFileSync(inside('right.cjs'), wrap(js, problem.js));
            if(problem.trap) writeFileSync(inside('trap.cjs'), wrap(js, applyTrap(problem)));
            writeFileSync(inside('right.py'), wrap(py, problem.py));
            problem.tests.forEach((test, i) => writeFileSync(inside(`${i}.in`), test));
        }
        await Promise.all([runAll(folder, imageOf('node'), 'cjs', 'node'), runAll(folder, imageOf('python'), 'py', 'python3')]);

        const numbers = existsSync(TARGET) ? Object.fromEntries(JSON.parse(readFileSync(TARGET, 'utf8')).map(({ slug, number }) => [slug, number])) : {};
        let last = Math.max(FIRST_NUMBER - 1, ...Object.values(numbers));
        const built = problems.map(problem => {
            const { title, difficulty, tags, notes, js, py, tests, trap } = problem;
            const slug = slugify(title);
            const answerOf = (program, i) => readFileSync(join(folder, slug, `${program}.${i}.in.out`), 'utf8').trim();
            const complain = (i, text) => { failed.push(title); console.log(`FAIL ${title}, test ${i + 1}: ${text}`); };
            const testCases = tests.map((input, i) => {
                const [output, python] = [answerOf('right.cjs', i), answerOf('right.py', i)];
                if(/^exit \d+$/m.test(output)) complain(i, readFileSync(join(folder, slug, `right.cjs.${i}.in.err`), 'utf8'));
                else if(output !== python) complain(i, `JavaScript says\n${output}\nand Python\n${python}\n${readFileSync(join(folder, slug, `right.py.${i}.in.err`), 'utf8')}`);
                return { input, output, isSample: i < SAMPLES };
            });
            if(trap && testCases.every(({ output }, i) => output === answerOf('trap.cjs', i))) complain(0, 'no test notices the trap');
            const code = around(problem);
            return {
                title, slug, difficulty, tags: ['Backend', ...tags],
                description: describe(problem), editorial: notes, testCases,
                codeStubs: [['JAVASCRIPT', code.js], ['TYPESCRIPT', code.js], ['PYTHON', code.py]].map(([language, snippets]) => ({ language, userSnippet: STUBS[language], ...snippets })),
                solutions: { JAVASCRIPT: js, TYPESCRIPT: js, PYTHON: py },
                // Numbers never change, because people search for them. New problems take the next ones
                number: numbers[slug] ?? ++last
            };
        });
        if(only) for(const { title, testCases } of built) console.log(title, testCases.map(({ input, output }) => `\n${input}\n  ->\n${output}\n`).join(''));
        console.log(`${built.length} problems, ${built.reduce((sum, { testCases }) => sum + testCases.length, 0)} tests, ${failed.length} failed`);
        if(failed.length > 0) process.exitCode = 1;
        else if(!only) writeFileSync(TARGET, `${JSON.stringify(built, null, 1)}\n`);
    } finally {
        rmSync(folder, { recursive: true });
    }
}

main(process.argv.slice(2));
