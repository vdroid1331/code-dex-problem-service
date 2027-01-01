// Makes problems.json from source/*.md. The answers of the tests are what the solution for PostgreSQL finds.
// Usage: node scripts/tables/build.js   The evaluator has to have been started once, because it makes the image of PostgreSQL
const { execFileSync } = require('child_process');
const { existsSync, readdirSync, readFileSync, writeFileSync } = require('fs');
const { join } = require('path');

const { describeTables, parse, toExample, toProblem } = require('./format');

const SOURCE = join(__dirname, 'source');
const TARGET = join(__dirname, 'problems.json');
const FIRST_NUMBER = 17601;
const PSQL = 'psql --no-psqlrc --quiet -v ON_ERROR_STOP=1 --host /sandbox';

const docker = (args, input) => execFileSync('docker', args, { input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'inherit'] });

function main() {
    const image = docker(['images', '--filter', 'reference=codedex-postgres', '--format', '{{.Repository}}:{{.Tag}}']).split('\n')[0];
    if(!image) throw new Error('There is no image named codedex-postgres. Start the evaluator once, which makes it');
    const container = docker(['run', '--rm', '--detach', '--network', 'none', '--tmpfs', '/sandbox:uid=1000', image, 'sleep', '600']).trim();
    const run = (script, input) => docker(['exec', '--interactive', container, 'sh', '-c', script], input).trim();
    try {
        run('cd /sandbox && cp -r /usr/local/pgdata data && chmod 700 data && pg_ctl -D data -l log -w start > /dev/null');
        const find = (tables, inserts, query) => {
            run(`${PSQL} -U postgres -c 'DROP DATABASE IF EXISTS test' -c 'CREATE DATABASE test'`);
            return run(`${PSQL} -U postgres -d test --csv --pset null=NULL`, `${tables}\n${inserts}\n${query}`);
        };
        const numbers = existsSync(TARGET) ? Object.fromEntries(JSON.parse(readFileSync(TARGET, 'utf8')).map(({ slug, number }) => [slug, number])) : {};
        let last = Math.max(FIRST_NUMBER - 1, ...Object.values(numbers));
        const problems = readdirSync(SOURCE).filter(file => file.endsWith('.md')).sort().flatMap(file => parse(readFileSync(join(SOURCE, file), 'utf8'))).map(source => {
            const outputs = source.tests.map(inserts => find(source.tables, inserts, source.sql));
            const shown = describeTables(source.tables).map(({ name }) => ({ name, rows: find(source.tables, source.tests[0], `SELECT * FROM ${name};`) }));
            const problem = toProblem(source, outputs, toExample(shown, outputs[0]));
            // Numbers never change, because people search for them. New problems take the next ones
            return { ...problem, number: numbers[problem.slug] ?? ++last };
        });
        writeFileSync(TARGET, `${JSON.stringify(problems, null, 1)}\n`);
        console.log(`${problems.length} problems, ${problems.reduce((sum, { testCases }) => sum + testCases.length, 0)} tests`);
    } finally {
        docker(['rm', '--force', container]);
    }
}

main();
