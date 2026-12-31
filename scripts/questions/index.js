// The questions without code that `npm run seed` adds. The name of each file starts with the number of its first question,
// and each file can also be uploaded in the admin panel. Add new questions at the end, or the numbers of the others change.
const { readdirSync, readFileSync } = require('fs');
const { join } = require('path');

const { importQuestionsSchema } = require('codedex-shared/contracts');

const slugify = require('../../src/utils/slugify');

const read = file => importQuestionsSchema.parse(JSON.parse(readFileSync(join(__dirname, file), 'utf8'))).questions.map((question, i) => ({
    problem: {
        ...question,
        kind: question.question.type === 'written' ? 'written' : 'choice',
        slug: question.slug ?? slugify(question.title),
        number: parseInt(file, 10) + i,
        codeStubs: [], testCases: []
    },
    solutions: {}
}));

module.exports = readdirSync(__dirname).filter(file => file.endsWith('.json')).sort().flatMap(read);
