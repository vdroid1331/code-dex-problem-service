// Adds the converted problems to the database in ATLAS_DB_URL. Problems whose title
// or slug is already there are left alone, so this is safe to run again.
// Usage: npm run seed:leetcode -- [--limit 50] [--difficulty easy] [--dry-run]
const fs = require('fs');
const path = require('path');
const { parseArgs } = require('util');
const mongoose = require('mongoose');

const { ATLAS_DB_URL } = require('../../src/config/server.config');
const Problem = require('../../src/models/problem.model');
const sanitizeMarkdownContent = require('../../src/utils/markdownSanitizer');

const FILE = path.join(__dirname, '../../data/leetcode.json');

async function seed() {
    const { values: options } = parseArgs({
        options: { limit: { type: 'string' }, difficulty: { type: 'string' }, 'dry-run': { type: 'boolean' } }
    });
    const limit = options.limit === undefined ? Infinity : Number(options.limit);
    if(!(limit > 0)) throw new Error('--limit has to be a positive number');
    if(options.difficulty && !['easy', 'medium', 'hard'].includes(options.difficulty)) throw new Error('--difficulty has to be easy, medium or hard');

    const problems = JSON.parse(fs.readFileSync(FILE, 'utf8'))
        .filter(problem => !options.difficulty || problem.difficulty === options.difficulty)
        .slice(0, limit)
        // The LeetCode number is dropped here: the model doesn't have it
        .map(problem => new Problem({ ...problem, status: 'published', description: sanitizeMarkdownContent(problem.description) }));
    for(const problem of problems) await problem.validate();

    const { host, pathname } = new URL(ATLAS_DB_URL);
    const target = `${host}${pathname}`;
    if(options['dry-run']) {
        console.log(`${problems.length} valid problems. Would add the new ones to ${target}`);
        return;
    }

    await mongoose.connect(ATLAS_DB_URL);
    const titles = new Set(await Problem.distinct('title'));
    const slugs = new Set(await Problem.distinct('slug'));
    const added = problems.filter(problem => !titles.has(problem.title) && !slugs.has(problem.slug));
    await Problem.insertMany(added);
    console.log(`Added ${added.length} problems to ${target}, ${problems.length - added.length} were already there`);
    await mongoose.disconnect();
}

seed().catch(error => {
    console.error(error);
    process.exit(1);
});
