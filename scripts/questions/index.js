// The questions without code that `npm run seed` adds, as JSON or as text. The name of each file starts with the number of its first question,
// and each file with JSON can also be uploaded in the admin panel. Add new questions at the end, or the numbers of the others change.
// Questions with a generator get their numbers from src/generators. What is stored is an example, users get their own.
const { readdirSync, readFileSync } = require('fs');
const { join } = require('path');

const { importQuestionsSchema } = require('codedex-shared/contracts');

const { ALL, generate } = require('../../src/generators');
const slugify = require('../../src/utils/slugify');

const FIRST_GENERATED = 14001;

/**
 * Questions as text, which are quicker to write: a title, "difficulty | tags", what is asked, the options, with + before
 * the right ones, which come first, and - before the others, or "= number unit", and the explanation after >. Each is one line.
 * A case to write about has the points of its checklist after *, and each paragraph of the explanation in a line of its own.
 */
function parseText(text) {
    return { questions: text.split(/^# /m).slice(1).map(block => {
        const [title, head, ...lines] = block.trim().split('\n');
        const [difficulty, tags] = head.split(' | ');
        const end = lines.findIndex(line => /^[+=*] /.test(line));
        const explained = lines.findIndex(line => line.startsWith('> '));
        const [answers, editorial] = [lines.slice(end, explained), lines.slice(explained)];
        if(end < 1 || explained <= end || editorial.some(line => !line.startsWith('> ')) || answers.some(line => !/^[-+=*] /.test(line))) throw new Error(`"${title}" can't be read`);
        const [, answer, unit] = answers[0].match(/^= (-?[\d.]+) (.+)$/) ?? [];
        return {
            title, difficulty, tags: tags.split(', '),
            description: lines.slice(0, end).join('\n'),
            question: answer ? { type: 'number', answer: Number(answer), tolerance: 0, unit }
                : answers[0].startsWith('* ') ? { type: 'written', checklist: answers.map(line => line.slice(2)) }
                : { type: 'options', options: answers.map(line => ({ text: line.slice(2), isRight: line.startsWith('+') })) },
            editorial: editorial.map(line => line.slice(2)).join('\n\n')
        };
    }) };
}

const readText = file => readFileSync(join(__dirname, file), 'utf8');
const read = file => importQuestionsSchema.parse(file.endsWith('.md') ? parseText(readText(file)) : JSON.parse(readText(file))).questions.map((question, i) => ({
    problem: {
        ...question,
        kind: question.question.type === 'written' ? 'written' : 'choice',
        slug: question.slug ?? slugify(question.title),
        number: parseInt(file, 10) + i,
        codeStubs: [], testCases: []
    },
    solutions: {}
}));

const generated = ALL.map(({ name, title, difficulty, tags }, i) => ({
    problem: {
        title, difficulty, tags, companies: [],
        ...generate(name, ''),
        kind: 'choice',
        slug: name,
        number: FIRST_GENERATED + i,
        codeStubs: [], testCases: []
    },
    solutions: {}
}));

module.exports = [...readdirSync(__dirname).filter(file => /^\d+-.+\.(json|md)$/.test(file)).sort().flatMap(read), ...generated];
