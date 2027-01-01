// Reads the problems about servers in source/*.md, and puts code around solutions. README.md describes the format
const { createHmac } = require('node:crypto');
const { readdirSync, readFileSync } = require('node:fs');
const { join } = require('node:path');

const SAMPLES = 2;
const REQUIRED = ['notes', 'js', 'py', 'test'];
const PARTS = [...REQUIRED, 'paper', 'schema', 'js-given', 'py-given', 'trap'];

const read = name => readFileSync(join(__dirname, name), 'utf8').trim();
const DRIVERS = { js: read('driver.js'), py: readFileSync(join(__dirname, 'driver.py'), 'utf8').trimEnd() };

const STUBS = {
    JAVASCRIPT: `/**
 * @param {{ method: string, path: string, query: object, headers: object, body: any, rawBody: string }} request
 * @returns {{ status: number, headers?: object, body?: any }} or a promise of it
 */
async function handle(request) {
    // Write your code here
    return { status: 404 };
}
`,
    TYPESCRIPT: `type Request = { method: string, path: string, query: Record<string, string>, headers: Record<string, string>, body: any, rawBody: string };
type Response = { status: number, headers?: Record<string, string>, body?: unknown };

async function handle(request: Request): Promise<Response> {
    // Write your code here
    return { status: 404 };
}
`,
    PYTHON: `def handle(request: dict) -> dict:
    # request has method, path, query, headers, body and raw_body
    # Write your code here
    return {"status": 404}
`
};

const RULES = `### How it works

Write a function \`handle\`. A real HTTP server calls it for each request and sends what it returns. What you store in variables stays there until the test ends.

- A request has \`method\`, \`path\` (without the query), \`query\` and \`headers\` (names in small letters), which are texts by name, and \`body\`, which was read from JSON, or is \`null\` (\`None\`) if there is none.
- Return the \`status\`, and if needed \`headers\` and a \`body\`, which becomes JSON.
- In Python, each request has a thread of its own. In JavaScript and TypeScript, \`handle\` can be \`async\`.

### How to read the tests

Each line is a request: \`POST /notes {"text": "Hi"} | X-User: ada > Location\` has a body, a header after \`|\`, and after \`>\` the headers of the answer that are shown. The answer is the status and the body, with its fields in alphabetical order.`;
// Only what the tests of a problem use
const MORE = [
    [/^wait /m, '- `wait 5` moves the clock of `now()` by 5 seconds.'],
    [/^together/m, '- The lines after `together` are sent at the same time. Their answers are shown in alphabetical order.'],
    [/> \$/, '- `> $token` remembers this field of the answer, and shows its name instead. `{{token}}` puts it into a later request. `$token:b` gives it the name `b`.'],
    [/^sql /m, '- `sql` runs a query on the database, and shows the rows.'],
    [/^given /m, '- `given` sets the variable `given`, which is there for your code, too.'],
    [/^report$/m, '- `report` shows what the given functions have written down.']
];

const base64url = text => Buffer.from(text).toString('base64url');
const hmac = (key, text, encoding) => createHmac('sha256', key).update(text).digest(encoding);
/** HMAC<key;text> is the signature in hexadecimal, and JWT<header;payload;key> a whole token. */
const fillIn = test => test
    .replace(/HMAC<(\w+);(.+?)>(?=$|[\s;])/gm, (_, key, text) => hmac(key, text, 'hex'))
    .replace(/JWT<(.+?);(.+?);([\w ]+)>/g, (_, header, payload, key) => {
        const signed = `${base64url(header)}.${base64url(payload)}`;
        return `${signed}.${hmac(key, signed, 'base64url')}`;
    });

/** All problems of a file. Each starts with a line of ===, and its parts with a line of ---. */
function parse(text) {
    return text.split(/^=== /m).slice(1).map(block => {
        const [head, ...lines] = block.split('\n');
        const [title, difficulty, tags] = head.split(' | ');
        const [statement, ...parts] = lines.join('\n').split(/^--- /m);
        const problem = { title, difficulty, tags: tags.split(', '), statement: statement.trim(), tests: [] };
        for(const part of parts) {
            const [name, ...content] = part.split('\n');
            if(!PARTS.includes(name)) throw new Error(`${title}: there is no part named "${name}"`);
            const inside = name === 'trap' ? content.join('\n').replace(/\n+$/, '') : content.join('\n').trim();
            if(name === 'test') problem.tests.push(fillIn(inside));
            else problem[name] = inside;
        }
        if(REQUIRED.some(name => !problem[name] && name !== 'test') || problem.tests.length < 4) throw new Error(`${title}: something is missing`);
        return problem;
    });
}

/** What comes before and after a solution. */
function around({ schema, 'js-given': js = '', 'py-given': py = '' }) {
    const database = schema && {
        js: `{\n    const { DatabaseSync } = require('node:sqlite');\n    globalThis.db = new DatabaseSync(':memory:');\n    db.exec(${JSON.stringify(schema)});\n}`,
        py: `import sqlite3\ndb = sqlite3.connect(":memory:", check_same_thread=False, isolation_level=None)\ndb.row_factory = sqlite3.Row\ndb.executescript(${JSON.stringify(schema)})`
    };
    const join = (...parts) => `${parts.filter(Boolean).join('\n\n')}\n`;
    return {
        js: { startSnippet: join("globalThis.now = () => now.clock;\nnow.clock = 1800000000;", database?.js, js), endSnippet: DRIVERS.js },
        py: { startSnippet: join('def now():\n    return now.clock\nnow.clock = 1800000000', database?.py, py), endSnippet: DRIVERS.py }
    };
}

function describe({ statement, paper, schema, tests }) {
    const text = tests.join('\n');
    const more = MORE.filter(([pattern]) => pattern.test(text)).map(([, line]) => line);
    return [
        statement,
        ...(paper ? [`From ${paper}.`] : []),
        ...(schema ? [`### The database\n\nIt is SQLite, in memory. In JavaScript and TypeScript, \`db\` is a [DatabaseSync](https://nodejs.org/api/sqlite.html): \`db.prepare('SELECT …').all(…)\`, \`.get(…)\` or \`.run(…)\`. In Python, it is a connection of [sqlite3](https://docs.python.org/3/library/sqlite3.html): \`db.execute("SELECT …", […])\`, whose rows can be read by name.\n\n\`\`\`sql\n${schema}\n\`\`\``] : []),
        RULES + (more.length > 0 ? `\n\n${more.join('\n')}` : '')
    ].join('\n\n');
}

const sources = () => readdirSync(join(__dirname, 'source')).filter(file => file.endsWith('.md')).sort().flatMap(file => parse(read(`source/${file}`)));

module.exports = { around, describe, parse, SAMPLES, sources, STUBS };
