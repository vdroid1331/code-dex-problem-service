// Reads the problems about tables in source/*.md. README.md describes the format
const { TABLE_STUBS } = require('codedex-shared/contracts');

const slugify = require('../../src/utils/slugify');

const SAMPLES = 2;
const CHECKERS = { ordered: { type: 'exact' }, unordered: { type: 'unordered' }, float: { type: 'float', tolerance: 0.001 } };
const PARTS = ['tables', 'notes', 'sql', 'mysql', 'pandas', 'test'];

/** All problems of a file. Each starts with a line of ===, and its parts with a line of ---. */
function parse(text) {
    return text.split(/^=== /m).slice(1).map(block => {
        const [head, ...lines] = block.split('\n');
        const [title, difficulty, tags, order] = head.split(' | ');
        const [statement, ...parts] = lines.join('\n').split(/^--- /m);
        const source = { title, difficulty, tags: tags.split(', '), checker: CHECKERS[order], statement: statement.trim(), tests: [] };
        for(const part of parts) {
            const [name, ...content] = part.split('\n');
            if(!PARTS.includes(name)) throw new Error(`${title}: there is no part named "${name}"`);
            const inside = content.join('\n').trimEnd();
            if(name === 'test') source.tests.push(inside);
            else source[name] = inside;
        }
        if(!source.checker || !source.tables || !source.notes || !source.sql || !source.pandas || source.tests.length < 4) throw new Error(`${title}: something is missing`);
        return source;
    });
}

/** Columns with a comma in their type, such as decimal(3, 1), stay in one piece. */
function describeTables(sql) {
    return [...sql.matchAll(/CREATE TABLE (\w+) \((.+)\);/g)].map(([, name, inside]) => {
        const parts = inside.split(/, (?![^(]*\))/);
        const key = parts.find(part => part.startsWith('PRIMARY KEY'))?.match(/\((.+)\)/)[1];
        const columns = parts.filter(part => !part.startsWith('PRIMARY KEY')).map(part => {
            const [, column, type, rest] = part.match(/^(\w+) (\w+(?:\([^)]*\))?)(.*)$/);
            const notes = [/PRIMARY KEY/.test(rest) && 'unique', !/NOT NULL|PRIMARY KEY/.test(rest) && 'can be `NULL`'].filter(Boolean);
            return { name: column, type: [type.replace(/^varchar.*/, 'text').replace(/\(.*/, ''), ...notes].join(', ') };
        });
        return { name, columns, key };
    });
}

const toTable = ([head, ...rows]) => [head, head.map(() => '---'), ...rows].map(cells => `| ${cells.join(' | ')} |`).join('\n');
const fromCsv = text => text.split('\n').map(line => line.split(','));

function toExample(tables, answer) {
    if(/"/.test(answer + tables.map(({ rows }) => rows).join(''))) throw new Error('An example has a comma or a quote, which its table can\'t show');
    return ['### Example 1', ...tables.map(({ name, rows }) => `**${name}**\n\n${toTable(fromCsv(rows))}`), 'The answer is:', toTable(fromCsv(answer))].join('\n\n');
}

function toProblem({ title, difficulty, tags, checker, statement, tables, notes, sql, mysql, pandas, tests }, outputs, example) {
    const described = describeTables(tables);
    const schema = described.map(({ name, columns, key }) => [
        `**${name}**`, toTable([['Column', 'Type'], ...columns.map(column => [column.name, column.type])]),
        ...(key ? [`There is only one row for each ${key.replace(/, /g, ' and ').replace(/\w+(?= |$)/g, word => word === 'and' ? word : `\`${word}\``)}.`] : [])
    ].join('\n\n'));
    const pandasStub = TABLE_STUBS.PANDAS
        .replace(/# The parameters.*\n/, '')
        .replace('my_table: pd.DataFrame', described.map(({ name }) => `${name}: pd.DataFrame`).join(', '));
    return {
        title, slug: slugify(title), difficulty,
        tags: ['Database', ...tags],
        description: [...schema, statement, example].join('\n\n'),
        editorial: notes,
        checker,
        codeStubs: Object.entries({ ...TABLE_STUBS, PANDAS: pandasStub }).map(([language, userSnippet]) => ({ language, startSnippet: '', userSnippet, endSnippet: '' })),
        testCases: tests.map((inserts, i) => ({ input: `${tables}\n${inserts}`.trim(), output: outputs[i], isSample: i < SAMPLES })),
        solutions: { SQL: sql, MYSQL: mysql ?? sql, PANDAS: pandasStub.replace(/\n {4}# Write[^]*/, () => `\n${pandas}`) }
    };
}

module.exports = { describeTables, parse, toExample, toProblem };
