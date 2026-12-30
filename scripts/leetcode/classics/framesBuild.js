// Adds the problems about DataFrames themselves, which are only for Pandas, to data/leetcode.json, and those that ask for a function in SQL.
// Every solution runs on the real Pandas of the evaluator, which has to be built next to this repo: npm run build in code-dex-evaluator-service.
// Usage: node framesBuild.js <folder with the downloads> <file> [slugs]
const fs = require('fs');
const path = require('path');

const { areRight } = require('./build');
const specs = require('./frameSpecs');
const { Random } = require('./random');
const { openSources, solutionFiles } = require('./sources');
const { checker } = require('./tables');

const EXECUTORS = path.join(__dirname, '../../../../code-dex-evaluator-service/dist/containers');
const AT_ONCE = 4;
const SIZES = [1, 2, 4, 6, 10, 15, 25, 40, 60, 100];
const SQL_TYPES = { int: 'int', float: 'double precision', object: 'varchar(200)' };

async function run(code, inputs, language = 'PANDAS') {
    const Executor = require(path.join(EXECUTORS, `${language.toLowerCase()}Executor`)).default;
    const { results, compileErrors } = await new Executor().collectEach({ code, limits: { timeMs: 10000 }, checker: { type: 'exact' } }, inputs);
    return results ?? inputs.map(() => ({ error: compileErrors }));
}

const toCell = value => value === null ? 'NULL' : typeof value === 'number' ? String(value) : `'${value.replace(/'/g, "''")}'`;

const toSql = (tables, rows) => Object.entries(tables).map(([name, columns]) => {
    const create = `CREATE TABLE ${name} (${Object.entries(columns).map(([column, type]) => `${column} ${SQL_TYPES[type]}`).join(', ')});`;
    return `${create}\nINSERT INTO ${name} VALUES\n${rows[name].map(row => `(${row.map(toCell).join(', ')})`).join(',\n')};`;
}).join('\n');

const grid = (head, rows) => [head, head.map(() => '---'), ...rows].map(row => `| ${row.map(cell => cell ?? 'None').join(' | ')} |`).join('\n');

function toStub({ tables, call, returns = 'pd.DataFrame', parameters, end }) {
    const names = Object.keys(tables);
    const list = parameters ?? names.map(name => `${name}: pd.DataFrame`).join(', ');
    return {
        language: 'PANDAS', startSnippet: '',
        userSnippet: `import pandas as pd\n\ndef ${call}(${list}) -> ${returns}:\n    # Write your code here\n    pass\n`,
        endSnippet: `\n\ndef solve(${names.join(', ')}):\n${(end ?? `return ${call}(${names.join(', ')})`).replace(/^/gm, '    ')}\n`
    };
}

function describe({ tables, text }, rows, output) {
    const [head, ...lines] = output.split('\n').map(line => line.split(','));
    return [
        ...Object.entries(tables).map(([name, columns]) => `DataFrame: \`${name}\`\n\n${grid(['Column Name', 'Type'], Object.entries(columns))}`), text, '**Example 1:**',
        ...Object.entries(tables).map(([name, columns]) => `**Input:** \`${name}\`\n\n${grid(Object.keys(columns), rows[name])}`), `**Output:**\n\n${grid(head, lines.map(line => line.map(cell => cell === 'NULL' ? null : cell)))}`
    ].join('\n\n');
}

/** The queries of a database have to find the same as Pandas. Returns what its users start with. */
async function checkQueries([language, { stub, end, solutions, wrong }], inputs, expected, check, source) {
    const published = language === 'MYSQL' ? solutionFiles(source, 'sql').map(({ code }) => code.trimEnd()) : [];
    const areAllRight = async code => {
        const results = await run(code + end, inputs, language);
        return (await areRight(inputs.map((input, i) => [check, input, expected[i], results[i].output?.trim() ?? 'failed']))).every(Boolean);
    };
    for(const code of [...solutions, ...published]) if(!(await areAllRight(code))) throw new Error(`${language} finds something else: ${code.slice(0, 300)}`);
    for(const code of [stub, wrong]) if(await areAllRight(code)) throw new Error(`${language} accepts ${code}`);
    return { language, startSnippet: '', userSnippet: stub, endSnippet: end };
}

async function build(spec, source) {
    const random = new Random(spec.slug);
    const made = [5, ...spec.sizes ?? SIZES].map(size => spec.make(random, size));
    const inputs = made.map(rows => toSql(spec.tables, rows));
    const stub = toStub(spec);
    const solutions = [{ name: 'ours', code: spec.solution }, ...solutionFiles(source, 'py').filter(({ name }) => !spec.leftOut || !name.startsWith(spec.leftOut))];
    const results = await Promise.all(solutions.map(({ code }) => run(code + stub.endSnippet, inputs)));
    const failed = results.flatMap((list, i) => list.filter(({ error }) => error).map(({ error }) => `${solutions[i].name}: ${error}`));
    if(failed.length > 0) throw new Error(failed[0]);
    const check = checker(Boolean(spec.isOrdered));
    const [ours, ...others] = results.map(list => list.map(({ output }) => output.trim()));
    if(others.length === 0) throw new Error('there is only our own solution');
    for(const other of others) if(!(await areRight(inputs.map((input, i) => [check, input, ours[i], other[i]]))).every(Boolean)) throw new Error('the solutions disagree');
    // What users start with, and returning the table as it is, have to be wrong
    for(const body of ['pass', ...spec.parameters ? [] : [`return ${Object.keys(spec.tables)[0]}`]]) {
        const attempts = await run(stub.userSnippet.replace('pass', body) + stub.endSnippet, inputs);
        if((await areRight(inputs.map((input, i) => [check, input, ours[i], attempts[i].output ?? 'failed']))).every(Boolean)) throw new Error(`"${body}" is accepted`);
    }
    const databases = await Promise.all(Object.entries(spec.queries ?? {}).map(entry => checkQueries(entry, inputs, ours, check, source)));
    return {
        slug: spec.slug, number: source.number, title: source.title, difficulty: spec.difficulty ?? 'easy', tags: spec.tags ?? ['Pandas'], checker: check, codeStubs: [...databases, stub],
        description: describe(spec, made[0], ours[0]), testCases: inputs.map((input, i) => ({ input, output: ours[i], isSample: i === 0 }))
    };
}

async function main([folder, outputFile, ...slugs]) {
    const sources = openSources(folder);
    const queue = specs.filter(({ slug }) => slugs.length === 0 || slugs.includes(slug));
    const kept = [];
    let refused = 0;
    await Promise.all(Array.from({ length: AT_ONCE }, async () => {
        for(let spec = queue.shift(); spec; spec = queue.shift()) {
            const { slug } = spec;
            try {
                kept.push(await build(spec, sources.get(slug)));
                console.log(`${slug}: ${kept.at(-1).testCases.length} tests`);
            } catch(error) {
                refused++;
                console.log(`- ${slug}: ${error.message.slice(0, 600)}`);
            }
        }
    }));
    const added = new Set(kept.map(({ slug }) => slug));
    const others = fs.existsSync(outputFile) ? JSON.parse(fs.readFileSync(outputFile, 'utf8')).filter(({ slug }) => !added.has(slug)) : [];
    fs.writeFileSync(outputFile, JSON.stringify([...others, ...kept].sort((a, b) => a.number - b.number), null, 1));
    console.log(`${kept.length} problems about DataFrames and functions, ${refused} refused`);
    process.exit();
}

if(require.main === module) main(process.argv.slice(2));
