// Reads source/*.md: problems about the design of classes. README.md describes the format.
const fs = require('fs');
const path = require('path');

const slugify = require('../../src/utils/slugify');
const { parseMethod, toCode } = require('../leetcode/classics/adapters');
const { toKotlin } = require('./kotlin');

const SOURCE = path.join(__dirname, 'source');
const CODE = /^```\w*\n([\s\S]*?)\n```$/;
const BLOCKS = ['Python', 'Java', 'Kotlin', 'Tests'];
/** What the names of the files begin with. */
const TOPICS = { 'p-': 'Design Patterns', 'q-': 'Mobile Development', 'r-': 'Software Engineering' };

function parse(text, file) {
    const [, title, difficulty, tags, className, init, methods, rest] = text.match(/^# (.+)\n(\w+) \| (.+)\nclass (\w+)\((.*)\)\n((?:\w+\(.*\) \S+\n)+)\n([\s\S]+)$/) ?? [];
    if(!title) throw new Error(`${file}: the beginning is wrong`);
    const [statement, ...parts] = rest.split(/^## (?=(?:Sample|Checklist|Design|Python|Java|Kotlin|Tests)$)/m);
    const sections = parts.map(part => [part.slice(0, part.indexOf('\n')), part.slice(part.indexOf('\n') + 1).trim()]);
    const get = name => {
        const found = sections.filter(([other]) => other === name);
        if(found.length !== 1) throw new Error(`${file}: needs one "${name}"`);
        if(!BLOCKS.includes(name)) return found[0][1];
        const code = found[0][1].match(CODE)?.[1];
        if(!code) throw new Error(`${file}: "${name}" has no code`);
        return code;
    };
    const samples = sections.filter(([name]) => name === 'Sample').map(([, text]) => {
        const [args, ...calls] = text.split('\n');
        return [JSON.parse(args), calls];
    });
    const topic = TOPICS[file.slice(0, 2)] ?? 'Low-Level Design';
    return {
        topic,
        title, slug: slugify(title), difficulty, tags: tags.split(', '),
        className, init, calls: methods.trim().split('\n'),
        statement: statement.trim(), samples,
        checklist: get('Checklist').split('\n').map(line => line.replace(/^- /, '')),
        design: get('Design'), tests: get('Tests'),
        solutions: { PYTHON: get('Python'), ...(topic === 'Mobile Development' ? { KOTLIN: get('Kotlin') } : { JAVA: get('Java') }) }
    };
}

const readSources = () => fs.readdirSync(SOURCE).filter(name => name.endsWith('.md')).sort()
    .flatMap(name => fs.readFileSync(path.join(SOURCE, name), 'utf8').split(/^={5,}\n/m).map(text => parse(`${text.trim()}\n`, `${name}: ${text.trim().split('\n', 1)[0]}`)));

/** What users start with and the code around it. A class of a user can well be called Adapter here. */
const toStubs = ({ className, init, calls }) => [
    ...toCode({ className, init, calls }).codeStubs.map(stub => ({ ...stub, endSnippet: stub.endSnippet.replace(/\bAdapter\b/g, 'JudgeAdapter') })),
    toKotlin({ className, init, calls })
];

/** Of the arguments of the constructor. */
const typesOf = init => parseMethod(`init(${init}) void`).params.map(({ type }) => type);

module.exports = { parse, readSources, toStubs, typesOf };
