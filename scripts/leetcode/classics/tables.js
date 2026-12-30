// The problems about tables: reads their tables and examples, makes more of them, and writes them as SQL
// that MySQL, PostgreSQL and SQLite, which makes the tables for Pandas, all understand.
const { decode } = require('../convert');

/** The same for each problem, but for the order. LeetCode also ignores how a name is written, and Pandas and MySQL round differently. */
const checker = isOrdered => ({
    type: 'custom',
    code: `import csv, io, re

ORDERED = ${isOrdered ? 'True' : 'False'}
NUMBER = re.compile(r"-?(0|[1-9]\\d*)(\\.\\d+)?(e[-+]?\\d+)?$", re.I)

def value(text):
    text = re.sub(r"^(\\d{4}-\\d\\d-\\d\\d) 00:00:00$", r"\\1", text)
    return float(text) if NUMBER.match(text) else text

def read(text):
    rows = [row or [""] for row in csv.reader(io.StringIO(text.strip("\\n")))]
    names = [name.strip().lower() for name in rows[0]] if rows else []
    return names, [[value(cell) for cell in row] for row in rows[1:]]

def same(a, b):
    if a == b: return True
    if isinstance(b, float) and a in ("t", "f"): a = float(a == "t")
    return isinstance(a, float) and isinstance(b, float) and abs(a - b) <= 6e-5 + 1e-9 * abs(b)

def same_row(a, b):
    return len(a) == len(b) and all(map(same, a, b))

def key(row):
    return [(0, round(cell, 2), "") if isinstance(cell, float) else (1, 0, cell) for cell in row]

def check(input, expected, actual):
    wanted, rows = read(expected)
    names, found = read(actual)
    if sorted(names) != sorted(wanted) or len(rows) != len(found): return False
    if names != wanted:
        if len(set(names)) < len(names): return False
        places = [names.index(name) for name in wanted]
        found = [[row[place] for place in places] for row in found]
    if all(map(same_row, found, rows)): return True
    if ORDERED: return False
    if all(map(same_row, sorted(found, key=key), sorted(rows, key=key))): return True
    if len(rows) > 500: return False
    for row in rows: # numbers that are almost the same can be sorted differently
        match = next((i for i, other in enumerate(found) if same_row(other, row)), None)
        if match is None: return False
        found.pop(match)
    return True
`
});

const toText = html => decode(html.replace(/<!--[^]*?-->/g, '').replace(/<[^>]+>/g, '')).replace(/\u00a0/g, ' ');

/** The rows of each table that is drawn in a text, with the line above it. */
function readGrids(text) {
    const grids = [];
    let grid;
    let title = '';
    for(const line of text.split('\n').map(line => line.trim())) {
        if(/^[|\s-]+$/.test(line)) continue; // a divider that isn't drawn with +
        if(line.startsWith('|')) {
            if(!grid) grids.push(grid = { title, rows: [] });
            grid.rows.push(line.replace(/^\||\|$/g, '').split('|').map(cell => cell.trim()));
        } else if(!line.startsWith('+') && line) {
            grid = undefined;
            title = line;
        } else if(!line && grid) {
            grid = undefined;
            title = '';
        }
    }
    return grids;
}

/** Columns with their types and possible values, and the key, of each table. */
function readTables(html) {
    const text = toText(html).split(/\bExample\b/)[0];
    return text.split(/^\s*Table:?\s+/m).slice(1).map(part => {
        const name = part.match(/^\w+/)[0];
        const columns = readGrids(part)[0].rows.slice(1).map(([column, type]) => ({ name: column, type: type.toLowerCase() }));
        const list = part.match(/\(([\w, ]+)\) (?:is|are) the (?:primary|unique)/i)?.[1] ?? part.match(/^\s*([\w, ]+?) (?:is|are) (?:the|a) (?:primary key|(?:column|combination of columns)[^.]*unique|unique|column of unique)/im)?.[1]
            ?? part.match(/(\w+) (?:column )?contains (?:unique|distinct) values/)?.[1] ?? part.match(/(\w+) is an auto-increment/)?.[1] ?? part.match(/(\w+) column uniquely identifies/)?.[1]
            ?? part.match(/\(?([\w, ]+?)\)? is (?:the combination of columns with|(?:a )?column (?:with|of)) unique/)?.[1] ?? part.match(/^\s*(\w+) is the id of[^.]* primary key/m)?.[1];
        const key = list?.split(/,\s*|\s+and\s+/).map(item => columns.find(column => column.name.toLowerCase() === item.trim().toLowerCase())?.name).filter(Boolean) ?? [];
        for(const column of columns) {
            if(/int|date/.test(column.type)) continue;
            // As in: status is an ENUM (category) type of ('a', 'b')
            const [, , list] = part.match(new RegExp(`\\b${column.name}\\b[^\n]*?([[(])((?:['"][\\w ]+['"][,\\s]*)+)[\\])]`, 'i')) ?? [];
            if(list) column.values = [...list.matchAll(/['"]([\w ]+)['"]/g)].map(([, value]) => value);
        }
        return { name, columns, key };
    });
}

/** [{ tables: { name: rows }, output }], where rows are lists of texts, or null. */
function readExamples(html, tables) {
    return toText(html).split(/Example ?\d*:/).slice(1).map(part => {
        const [input, output] = part.split(/Output:?/);
        const found = {};
        for(const { title, rows } of readGrids(input)) {
            const table = tables.find(({ name }) => new RegExp(`\\b${name}\\b`, 'i').test(title)) ?? (tables.length === 1 ? tables[0] : undefined);
            if(!table) throw new Error(`there is no table for "${title}"`);
            const places = table.columns.map(({ name }) => rows[0].findIndex(cell => cell.toLowerCase() === name.toLowerCase()));
            if(places.includes(-1)) throw new Error(`the example of ${table.name} has other columns`);
            found[table.name] = rows.slice(1).map(row => places.map(place => /^null$/i.test(row[place]) ? null : row[place]));
        }
        if(tables.some(({ name }) => !found[name])) throw new Error('the example lacks a table');
        const [grid] = readGrids(output);
        return { tables: found, output: grid.rows.map(row => row.map(text => /^\d{4}-\d{1,2}-\d{1,2}$/.test(text) ? padded(text) : text).map(cell => /[",]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : /^null$/i.test(cell) ? 'NULL' : cell).join(',')).join('\n') };
    });
}

const isNumber = type => /int|^num|dec|float|double/.test(type);
const isDate = type => /^date$/.test(type);
const isTime = type => /datetime|timestamp/.test(type);

function sqlType({ name, type }, key) {
    if(/int/.test(type)) return type === 'bigint' ? 'bigint' : 'int';
    if(/dec|^num/.test(type)) return 'decimal(12, 2)';
    if(/float|double/.test(type)) return 'double precision';
    if(isDate(type)) return 'date';
    if(isTime(type)) return 'timestamp';
    // Keys can't be longer in MySQL
    return key.includes(name) ? 'varchar(200)' : 'varchar(1000)';
}

/** As in 2019-07-01, which all of them understand. */
const padded = date => date.replace(/^(\d+)\/(\d+)\/(\d{4})$/, '$3-$1-$2').replace(/-(\d)(?!\d)/g, '-0$1');
const quote = (value, type) => value === null ? 'NULL' : isNumber(type) ? value : `'${(isDate(type) || isTime(type) ? padded(value) : value).replace(/'/g, "''")}'`;

/** Without keys, the rows stay in this order. */
function toSql(tables, rows, hasKeys = true) {
    return tables.map(({ name, columns, key }) => [
        `CREATE TABLE ${name} (${columns.map(column => `${column.name} ${sqlType(column, key)}`).join(', ')}${hasKeys && key.length > 0 ? `, PRIMARY KEY (${key.join(', ')})` : ''});`,
        ...(rows[name].length > 0 ? [`INSERT INTO ${name} VALUES\n${rows[name].map(row => `(${row.map((value, i) => quote(value, columns[i].type)).join(', ')})`).join(',\n')};`] : [])
    ].join('\n')).join('\n');
}

const DAY = 86400000;
const shift = (value, ms) => new Date(Date.parse(`${value.replace(' ', 'T')}${value.includes(' ') ? 'Z' : ''}`) + ms).toISOString().replace('T', ' ').slice(0, value.length);

/**
 * More tables like those of the examples: each value comes from the same column, or is close to one that does.
 * `rules` are those of the problem in tableRules.js. Without a result, the tables would break them.
 */
function makeTables(random, { tables, examples, rules = {} }, size) {
    const { refs = {}, pools = {}, fix = made => made, holds = () => true } = rules;
    const made = {};
    const refOf = (table, column) => refs[`${table.name}.${column.name}`];
    // Those that others refer to come first
    const isTarget = ({ name }) => Object.entries(refs).some(([from, to]) => to === name && !from.startsWith(`${name}.`));
    const waiting = [...tables.filter(isTarget), ...tables.filter(table => !isTarget(table))];
    const isReady = table => table.columns.map(column => refOf(table, column)).every(target => !target || target === table.name || made[target]);
    while(waiting.length > 0) {
        const [table] = waiting.splice(Math.max(0, waiting.findIndex(isReady)), 1);
        const { name, columns, key } = table;
        const pool = Object.fromEntries(columns.map((column, i) => [column.name,
            [...examples.flatMap(example => example.tables[name].map(row => row[i])), ...(column.values ?? []), ...(pools[column.name] ?? [])]]));
        const single = key.length === 1 && !refs[`${name}.${key[0]}`] ? columns.find(column => column.name === key[0]) : undefined;
        const count = random.int(1, size);
        const ids = single && newKeys(random, single, pool[single.name], count);
        const rows = [];
        const seen = new Set();
        for(let i = 0; i < count; i++) {
            const row = {};
            for(const column of columns) {
                const target = refOf(table, column);
                const from = target === name ? ids.filter((_, place) => place !== i) : target && made[target].map(other => other[tables.find(({ name }) => name === target).key[0]]);
                const mayBeNull = pool[column.name].includes(null);
                row[column.name] = column === single ? ids[i]
                    : target ? (mayBeNull && random.chance(0.2) || from.length === 0 ? null : random.pick(from))
                        : makeValue(random, column, pool[column.name], Boolean(pools[column.name]));
                if(target && row[column.name] === null && !mayBeNull) row.isBroken = true;
            }
            // Nobody plays against themselves, or calls themselves
            const same = Object.values(Object.groupBy(columns.filter(column => refOf(table, column)), column => refOf(table, column)));
            if(same.some(group => new Set(group.map(({ name }) => row[name])).size < group.length)) continue;
            const id = JSON.stringify(key.length > 0 ? key.map(column => row[column]) : i);
            if(row.isBroken || key.some(column => row[column] === null) || seen.has(id)) continue;
            seen.add(id);
            rows.push(row);
        }
        made[name] = rows;
    }
    const fixed = fix(made, random);
    return holds(fixed) ? Object.fromEntries(tables.map(({ name, columns }) => [name, fixed[name].map(row => columns.map(column => row[column.name]))])) : undefined;
}

/** Those of the examples in another order, and new ones. */
function newKeys(random, { type }, known, count) {
    const old = random.shuffle([...new Set(known.filter(value => value !== null))]);
    const highest = Math.max(0, ...old.map(Number));
    const more = Array.from({ length: count }, (_, i) => /int/.test(type) ? String(highest + 1 + i) : `${random.pick(old)}${i + 2}`);
    return random.shuffle([...new Set([...old.slice(0, Math.ceil(count * 0.8)), ...more])].slice(0, count));
}

function makeValue(random, { name, type, values }, pool, isFixed) {
    const value = random.pick(pool);
    if(value === null || values || isFixed || random.chance(0.5) || /id$|_no$|number|year|month|key|rating|version/i.test(name)) return value;
    if(/int/.test(type)) {
        const step = Math.max(1, Math.round(Math.abs(Number(value)) / random.pick([10, 100])));
        return String(Math.max(Math.min(1, Number(value)), Number(value) + random.int(-3, 3) * step));
    }
    if(isDate(type)) return shift(padded(value), random.int(-3, 3) * DAY);
    if(isTime(type)) return shift(padded(value), random.int(-3, 3) * DAY * random.pick([1, 0.25]));
    return value;
}

/**
 * Columns that hold the key of another table, unless tableRules.js says something else: those with its name, and those
 * with other names whose values are all there in the examples.
 */
function guessRefs(tables, examples) {
    const refs = {};
    const valuesOf = ({ name, columns }, column) => {
        const at = columns.findIndex(other => other.name === column);
        return examples.map(example => example.tables[name].map(row => row[at]).filter(value => value !== null));
    };
    tables.forEach((table, i) => {
        const isOwnKey = name => table.key.length === 1 && table.key[0] === name;
        for(const { name, type } of table.columns) {
            const known = valuesOf(table, name);
            const targets = tables.filter((target, place) => place !== i && target.key.length === 1).filter((target) => {
                const keys = valuesOf(target, target.key[0]);
                return known.every((values, at) => values.every(value => keys[at].includes(value)));
            });
            const same = targets.find(target => target.key[0].toLowerCase() === name.toLowerCase() && (!isOwnKey(name) || (name !== 'id' && tables.indexOf(target) < i)));
            const isLikely = /int/.test(type) && !isOwnKey(name) && !/^id$|project|department|group|topic/i.test(name) && /(id|by|from|to|team|player|buyer|seller|host|guest|winner|loser)_?\d?$/i.test(name);
            // A small number is in many tables by chance, so the names have to fit as well
            const fits = ({ name: target }) => target.toLowerCase().startsWith(name.toLowerCase().replace(/_?id$/, '')) || /user|customer|person|employee|player|team|driver/i.test(target);
            const other = isLikely && targets.length === 1 && fits(targets[0]) && known.flat().length > 0 ? targets[0] : undefined;
            if(same ?? other) refs[`${table.name}.${name}`] = (same ?? other).name;
        }
    });
    return refs;
}

const quoted = names => names.map(name => `\`${name}\``).join(', ');
const grid = (names, rows) => ['', names, names.map(() => '---'), ...rows, ''].map(row => Array.isArray(row) ? `| ${row.map(cell => String(cell ?? 'null').replace(/\|/g, '\\|')).join(' | ')} |` : row).join('\n');

/** A statement with our own text. The columns, keys and possible values are those that readTables found. A text with "twice" says itself whether rows repeat. */
function describeTables({ tables, text, results, isOrdered, examples }) {
    const parts = tables.map(({ name, columns, key }) => [
        `**Table:** \`${name}\``, grid(['Column', 'Type'], columns.map(column => [column.name, column.type])),
        ...(key.length === 0 ? (/twice/.test(text) ? [] : ['The same row can be there more than once.']) : key.length === 1 ? [`\`${key[0]}\` is different in every row.`] : [`${quoted(key)}, all together, are different in every row.`]),
        ...columns.filter(({ values }) => values).map(column => `\`${column.name}\` is one of ${quoted(column.values)}.`)
    ].join('\n'));
    const shown = examples.map(({ rows, output }, i) => [
        `**Example ${i + 1}:**`,
        ...tables.map(({ name, columns }) => `\`${name}\`\n${grid(columns.map(column => column.name), rows[name])}`),
        `**Output:**\n${grid(...readOutput(output))}`
    ].join('\n\n'));
    return [...parts, text, `Return the column${results.length > 1 ? 's' : ''} ${quoted(results)}.${isOrdered ? '' : ' The rows can be in any order.'}`, ...shown].join('\n\n').replace(/\n{3,}/g, '\n\n');
}

/** Names and rows of a result, which is written as CSV. */
function readOutput(output) {
    const [names, ...rows] = output.trimEnd().split('\n').map(line => [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(([, inQuotes, plain]) => inQuotes?.replace(/""/g, '"') ?? (plain === 'NULL' ? 'null' : plain)));
    return [names, rows];
}

const LINE = '\\+(?:-+\\+)+ *\\n';
const ROW = '\\|.*\\n';
/** The tables of a statement are drawn with + and -, which only looks right in letters of the same width. */
function toMarkdownTables(markdown) {
    // Few rows have a note after them, which gets a column without a name
    const cellsOf = row => row.trim().replace(/^\||\|$/g, '').split('|').map(cell => cell.trim());
    return `${markdown}\n`.replace(new RegExp(`${LINE}(${ROW})(?:${LINE})?((?:${ROW}|${LINE})*)`, 'g'), (text, header, body) => {
        const names = cellsOf(header);
        const rows = body.split('\n').filter(line => line.startsWith('|')).map(cellsOf);
        const width = Math.max(...rows.map(row => row.length), names.length);
        if(width > names.length + 1) return text;
        for(const row of [names, ...rows]) row.push(...Array(width - row.length).fill(''));
        return ['', names, names.map(() => '---'), ...rows, '', ''].map(row => Array.isArray(row) ? `| ${row.join(' | ')} |` : row).join('\n');
    }).replace(/\n{3,}/g, '\n\n').trimEnd();
}

module.exports = { checker, describeTables, guessRefs, makeTables, readExamples, readTables, toSql, toText, toMarkdownTables };
