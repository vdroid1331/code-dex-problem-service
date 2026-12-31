// Adds the problems about tables to data/leetcode.json. Every query runs on the real MySQL, PostgreSQL and Pandas of
// the evaluator, which has to be built next to this repo: npm run build in code-dex-evaluator-service.
// --paid does the same for problems that LeetCode sells. Their statements come from paid/, in our own words.
// Usage: node tablesBuild.js <folder with the downloads> <file> [--paid] [slugs]
const fs = require('fs');
const path = require('path');

const { TABLE_STUBS } = require('codedex-shared/contracts');

const { toMarkdown } = require('../convert');
const { areRight } = require('./build');
const dynamicTables = require('./dynamicTables');
const ownSolutions = require('./tableSolutions');
const paid = require('./paid');
const { Random } = require('./random');
const { openSources, readDetails, solutionFiles } = require('./sources');
const tableRules = require('./tableRules');
const { checker, describeTables, guessRefs, makeTables, readExamples, readTables, toMarkdownTables, toSql, toText } = require('./tables');

const EVALUATOR = path.join(__dirname, '../../../../code-dex-evaluator-service/dist/containers');
const EXECUTORS = { MYSQL: 'mysqlExecutor', SQL: 'sqlExecutor', PANDAS: 'pandasExecutor' };
const AT_ONCE = 4;
const SIZES = [2, 3, 5, 8, 8, 12, 12, 15, 15, 20, 20, 30, 30, 40, 60, 100, 100, 200];
const MOST_HIDDEN = 14;

/** Problems that change a table, whose result is the table itself. */
const CHANGES = { 'delete-duplicate-emails': 'Person', 'swap-sex-of-employees': 'Salary' };
/** MySQL functions, which PostgreSQL writes in another way. */
const LEFT_OUT = new Set(['nth-highest-salary']);

async function run(language, code, inputs) {
    const Executor = require(path.join(EVALUATOR, EXECUTORS[language])).default;
    const { results, compileErrors } = await new Executor().collectEach({ code, limits: { timeMs: 10000 }, checker: { type: 'exact' } }, inputs);
    return results ?? inputs.map(() => ({ error: compileErrors }));
}

async function eachAtOnce(items, count, work) {
    const queue = [...items];
    await Promise.all(Array.from({ length: count }, async () => {
        while(queue.length > 0) await work(queue.shift());
    }));
}

/** The Pandas function has the name and parameters that it has on LeetCode. */
function toStubs(slug, tables, details, solution) {
    const names = tables.map(({ name }) => name);
    const changed = CHANGES[slug];
    const HEAD = /^def (\w+)\(([^)]*)\)/m;
    const [, published] = solution?.match(HEAD) ?? [];
    const code = [details?.code_snippets.find(({ lang }) => lang === 'pythondata')?.code].find(code => HEAD.test(code))
        ?? `import pandas as pd\n\ndef ${published ?? slug.replace(/-/g, '_')}(${names.map(name => `${name}: pd.DataFrame`).join(', ')}) -> pd.DataFrame:\n    `;
    const [, name, list] = code.match(HEAD);
    const key = text => text.toLowerCase().replace(/_/g, '');
    const parameters = list.split(',').map(parameter => parameter.trim().split(':')[0]);
    const args = parameters.map((parameter, i) => names.find(name => key(name) === key(parameter)) ?? (parameters.length === names.length ? names[i] : undefined));
    if(args.includes(undefined)) throw new Error(`no table for each of ${list}`);
    const call = `${name}(${args.join(', ')})`;
    const sql = changed ? { userSnippet: '-- Write your statement here, and end it with a semicolon\n', endSnippet: `\nSELECT * FROM ${changed};` } : { userSnippet: TABLE_STUBS.SQL, endSnippet: '' };
    return [
        { language: 'SQL', startSnippet: '', ...sql },
        { language: 'MYSQL', startSnippet: '', ...sql },
        { language: 'PANDAS', startSnippet: '', userSnippet: `${code.trimEnd()}\n    # Write your code here\n    pass\n`, endSnippet: `\n\ndef solve(${names.join(', ')}):\n    ${changed ? `${call}\n    return ${changed}` : `return ${call}`}\n` }
    ];
}

function solutionsOf(slug, source, codeStubs) {
    const end = language => codeStubs.find(stub => stub.language === language).endSnippet;
    const own = Object.entries(ownSolutions[slug] ?? {}).map(([language, code]) => ({ name: `own ${language}`, language, code }));
    const queries = solutionFiles(source, 'sql').map(({ name, code }) => ({ name, language: 'MYSQL', code: code.trimEnd().replace(/;?$/, ';') }));
    const scripts = solutionFiles(source, 'py').map(({ name, code }) => ({ name, language: 'PANDAS', code }));
    // The same queries often run on PostgreSQL too
    const others = queries.map(query => ({ ...query, language: 'SQL', isGuess: true }));
    return [...queries, ...scripts, ...own, ...others].map(solution => ({ ...solution, code: solution.code + end(solution.language) }));
}

/** Ordered results are only fair when no two rows could come in either order. */
function isOrdered(html) {
    const text = toText(html).split(/\bExample\b/)[0];
    return !/any order|sorted in any/i.test(text) && /(?:return|result)[^\n]*(?:order(?:ed)?|sort(?:ed)?)[^\n]* by|in (?:ascending|descending) order/i.test(text);
}

function prepare(slug, source, details) {
    const text = fs.readFileSync(path.join(source.doocs, 'README_EN.md'), 'utf8');
    const html = text.slice(text.indexOf('<!-- description:start -->') + 26, text.indexOf('<!-- description:end -->'));
    const { keys = {}, types = {}, values = {}, columns: forgotten = {} } = tableRules[slug] ?? {};
    const tables = readTables(html).map(({ name, columns, key }) => ({ name, key: keys[name] ?? key, columns: [...forgotten[name] ?? [], ...columns].map(column => ({ ...column, type: types[column.name] ?? column.type, values: values[column.name] ?? column.values })) }));
    const examples = readExamples(html, tables);
    // A row without its id goes on with the one above
    for(const { tables: found } of examples) for(const { name } of tables.filter(({ key }) => key.length > 0)) {
        found[name] = found[name].reduce((rows, row) => row[0] === '' ? [...rows.slice(0, -1), rows.at(-1).map((cell, i) => `${cell} ${row[i]}`.trim())] : [...rows, row], []);
    }
    const random = new Random(slug);
    const own = paid.statements.get(slug)?.text;
    const rules = own ? { refs: guessRefs(tables, examples), ...tableRules[slug] } : tableRules[slug];
    const reordered = rows => Object.fromEntries(Object.entries(rows).map(([name, list]) => [name, [...list].reverse()]));
    const toCase = (rows, expected) => ({ rows, input: toSql(tables, rows), twin: toSql(tables, reordered(rows), false), expected, isSample: expected !== undefined, votes: 0 });
    const cases = examples.map(example => toCase(example.tables, tableRules[slug]?.output ?? example.output));
    const seen = new Set(cases.map(({ input }) => input));
    for(const size of [...SIZES, ...SIZES]) {
        const rows = makeTables(random, { tables, examples, rules }, size);
        const made = rows && toCase(rows);
        if(made && !seen.has(made.input)) cases.push(made);
        if(made) seen.add(made.input);
    }
    const codeStubs = toStubs(slug, tables, details, solutionFiles(source, 'py')[0]?.code);
    return {
        slug, tables, html, own, cases, codeStubs, checker: checker(isOrdered(html)), isOrdered: isOrdered(html), solutions: solutionsOf(slug, source, codeStubs),
        number: source.number, title: source.title, difficulty: text.match(/^difficulty: (\w+)/m)[1].toLowerCase()
    };
}

/** The same for those of dynamicTables.js. */
function prepareDynamic(slug, source) {
    const { tables, pandas, make, examples, text, isOrdered = false, keepsOrder = false, solutions } = dynamicTables[slug];
    const random = new Random(slug);
    const toCase = ({ tables: mine = tables, rows }, output) => {
        const reordered = Object.fromEntries(Object.entries(rows).map(([name, list]) => [name, keepsOrder ? list : [...list].reverse()]));
        return { tables: mine, rows, input: toSql(mine, rows), twin: toSql(mine, reordered, false), expected: output, isSample: output !== undefined };
    };
    const cases = [...examples.map(example => toCase(example, example.output)), ...[...SIZES, ...SIZES].map(size => make(random, size)).map(made => toCase(made.rows ? made : { rows: made }))];
    const codeStubs = [
        ...['SQL', 'MYSQL'].map(language => ({ language, startSnippet: '', userSnippet: TABLE_STUBS.SQL, endSnippet: '' })),
        { language: 'PANDAS', startSnippet: '', userSnippet: `${pandas.code.trimEnd()}\n    # Write your code here\n    pass\n`, endSnippet: `\n\ndef solve(${tables.map(({ name }) => name).join(', ')}):\n    return ${pandas.call}\n` }
    ];
    const { difficulty } = fs.readFileSync(path.join(source.doocs, 'README_EN.md'), 'utf8').match(/^difficulty: (?<difficulty>\w+)/m).groups;
    return {
        slug, tables, own: text, cases, codeStubs, checker: checker(isOrdered), isOrdered, number: source.number, title: source.title, difficulty: difficulty.toLowerCase(),
        solutions: Object.entries(solutions).map(([language, code]) => ({ name: `own ${language}`, language, code: code + codeStubs.find(stub => stub.language === language).endSnippet }))
    };
}

/** Says why it can't be used, or nothing. */
async function check(problem) {
    const { cases, solutions, tables, codeStubs } = problem;
    const inputs = cases.map(({ input }) => input);
    const samples = cases.filter(({ isSample }) => isSample);
    await Promise.all(solutions.map(async solution => solution.results = await run(solution.language, solution.code, inputs)));
    const compare = (expected, actual) => areRight(cases.map(({ input }, i) => [problem.checker, input, expected[i], actual[i]]));

    for(const solution of solutions) {
        const outputs = solution.results.map(({ output }) => output);
        solution.isGood = outputs.slice(0, samples.length).every(output => output !== undefined)
            && areRight(samples.map(({ input, expected }, i) => [problem.checker, input, expected, outputs[i]])).every(Boolean);
        solution.outputs = outputs;
    }
    const good = solutions.filter(({ isGood }) => isGood);
    problem.remarks = solutions.filter(({ isGood, isGuess }) => !isGood && !isGuess).map(({ name, results }) => `${name}: ${results.find(({ error }) => error)?.error ?? 'an example has another output'}`);
    const [first] = good.filter(({ language }) => language === 'MYSQL');
    if(!first) return 'no query passes the examples';
    const independent = new Set(good.filter(({ isGuess }) => !isGuess).map(({ code }) => code.replace(/\s+/g, ' ')));
    if(independent.size < 2) return 'only one solution passes the examples';

    const outputs = first.outputs.map(output => output ?? '');
    const agreements = good.map(solution => compare(outputs, solution.outputs.map(output => output ?? 'failed')));
    const twins = problem.isOrdered ? compare(outputs, (await run(first.language, first.code, cases.map(({ twin }) => twin))).map(({ output }) => output ?? 'failed')) : cases.map(() => true);
    cases.forEach((test, i) => {
        test.output = outputs[i];
        test.isKept = first.outputs[i] !== undefined && agreements.every(agreement => agreement[i]) && twins[i];
    });
    problem.agreed = good.map(({ name, language }, i) => `${language} ${name} ${agreements[i].filter(Boolean).length}/${cases.length}`);
    if(samples.some(({ isKept }) => !isKept)) return 'the solutions disagree about an example';

    // Every language has to read the tables of every test in the same way
    const wrong = new Set();
    await Promise.all(tables.map(async ({ name }) => {
        const [mine, ...others] = await Promise.all([['MYSQL', `SELECT * FROM ${name};`], ['SQL', `SELECT * FROM ${name};`], ['PANDAS', `def solve(${name}):\n    return ${name}\n`]]
            .map(([language, code]) => run(language, code, inputs)));
        for(const other of others) {
            areRight(inputs.map((input, i) => [checker(false), input, mine[i].output ?? '', other[i].output ?? `failed ${other[i].error}`])).forEach((isRight, i) => !isRight && wrong.add(i));
            if(other[0].error) problem.remarks.push(other[0].error);
        }
    }));
    if(wrong.has(0)) return `the tables can't be read in every language: ${problem.remarks.at(-1)}`;
    // Empty stubs of Pandas have to compile, with their driver
    const [stub] = await run('PANDAS', codeStubs[2].userSnippet + codeStubs[2].endSnippet, inputs.slice(0, 1));
    if(!CHANGES[problem.slug] && !/solve has to return a DataFrame, not NoneType/.test(stub.error)) return `the start code of Pandas fails: ${stub.error}`;

    const hidden = cases.filter((test, i) => !test.isSample && test.isKept && !wrong.has(i));
    // Many different results first, then the empty ones
    const isEmpty = ({ output }) => !output.includes('\n');
    const full = hidden.filter(test => !isEmpty(test));
    const outputsSeen = new Set(full.map(({ output }) => output));
    if(outputsSeen.size < (tableRules[problem.slug]?.results ?? 4)) return `only ${outputsSeen.size} good tests with a result, of ${hidden.length}`;
    if(problem.own) {
        // The examples of LeetCode stay out of these
        const sizeOf = ({ rows }) => Object.values(rows).reduce((sum, list) => sum + list.length, 0);
        const lengthOf = ({ output }) => output.trimEnd().split('\n').length - 1;
        const wanted = 5 * tables.length;
        const score = test => Math.abs(sizeOf(test) - wanted) + (lengthOf(test) < 2 ? 3 : 0) + (lengthOf(test) > 12 ? 9 : 0);
        const [example] = [...full].sort((a, b) => score(a) - score(b));
        example.isSample = true;
        problem.examples = [example];
        problem.tables = example.tables ?? tables;
        samples.splice(0, samples.length, example);
        full.splice(full.indexOf(example), 1);
    }
    const picked = new Set([...full.slice(0, 5), ...full.slice(-(MOST_HIDDEN - 6)), ...hidden.filter(isEmpty).slice(0, 1)]);
    problem.tests = [...samples, ...hidden.filter(test => picked.has(test))];
    problem.results = readColumns(problem.examples?.[0].output ?? first.outputs[0]);
}

const readColumns = output => output.split('\n')[0].split(',').map(name => name.replace(/^"|"$/g, ''));

async function main([folder, outputFile, ...rest]) {
    const isPaid = rest[0] === '--paid';
    const slugs = isPaid ? rest.slice(1) : rest;
    const details = readDetails(folder);
    const wanted = [...openSources(folder)].filter(([slug, source]) => slugs.length > 0 ? slugs.includes(slug)
        : source.isPaid === isPaid && (!isPaid || paid.statements.has(slug) || dynamicTables[slug]) && !LEFT_OUT.has(slug) && /^tags:\n(?: +- .*\n)*? +- Database$/m.test(fs.readFileSync(path.join(source.doocs, 'README_EN.md'), 'utf8')));
    const [done, refused] = [[], {}];
    await eachAtOnce(wanted, AT_ONCE, async ([slug, source]) => {
        try {
            const problem = dynamicTables[slug] ? prepareDynamic(slug, source) : prepare(slug, source, details.get(slug));
            const reason = await check(problem);
            const saysOrder = /\b(Sort|sorted) by\b|\bSort\b|order of the rows|in this order|Return them in turns|Keep the order/.test(problem.own);
            if(problem.own && saysOrder !== problem.isOrdered) problem.remarks.push(`our text says ${saysOrder ? 'an order' : 'no order'}, but LeetCode doesn't agree`);
            if(reason) refused[slug] = [reason, ...problem.remarks];
            else done.push(problem);
            console.log(reason ? `- ${slug}: ${reason}` : `${slug}: ${problem.tests.length} tests, ${problem.isOrdered ? 'ordered' : 'any order'}. ${problem.agreed.join(', ')}`, problem.remarks.length > 0 ? `\n    ${problem.remarks.map(remark => remark.slice(0, 200)).join('\n    ')}` : '');
        } catch(error) {
            refused[slug] = [error.message];
            console.log(`- ${slug}: ${error.stack.slice(0, 400)}`);
        }
    });

    const kept = done.map(({ slug, number, title, difficulty, html, tests, codeStubs, checker, ...problem }) => ({
        slug, number, title, difficulty, tags: ['Database'], checker, codeStubs, description: problem.own ? describeTables({ ...problem, text: problem.own }) : toMarkdownTables(toMarkdown(html.replace(/<!--[^]*?-->/g, ''))),
        testCases: tests.map(({ input, output, isSample }) => ({ input, output, isSample }))
    }));
    const added = new Set(kept.map(({ slug }) => slug));
    const others = fs.existsSync(outputFile) ? JSON.parse(fs.readFileSync(outputFile, 'utf8')).filter(({ slug }) => !added.has(slug)) : [];
    fs.writeFileSync(outputFile, JSON.stringify([...others, ...kept].sort((a, b) => a.number - b.number), null, 1));
    console.log(`${kept.length} problems about tables, ${Object.keys(refused).length} refused`);
    process.exit();
}

if(require.main === module) main(process.argv.slice(2));
