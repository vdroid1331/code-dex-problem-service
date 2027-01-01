// The problems about pages that `npm run seed` adds. Browsers test them, not the judge. README.md describes how they are written
const { readdirSync, readFileSync } = require('fs');
const { join } = require('path');

const { importedQuestionSchema } = require('codedex-shared/contracts');

const slugify = require('../../src/utils/slugify');
const { parse } = require('./format');

/** Add new problems at the end of the last file, or the numbers of the others change. */
const FIRST_NUMBER = 17751;
const SOURCE = join(__dirname, 'source');

const sources = readdirSync(SOURCE).sort().flatMap(file => parse(readFileSync(join(SOURCE, file), 'utf8')));

module.exports = sources.map(({ traps: _, ...problem }, i) => ({
    problem: { ...importedQuestionSchema.parse(problem), kind: 'page', slug: slugify(problem.title), number: FIRST_NUMBER + i, codeStubs: [], testCases: [] },
    solutions: {}
}));
module.exports.sources = sources;
