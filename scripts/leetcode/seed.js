// Adds the converted problems to the database in ATLAS_DB_URL. Problems whose title
// or slug is already there are left alone, so this is safe to run again. With --update, those that
// were imported before get the tests and languages of the file, and keep their ids. Then come the plans in scripts/plans.
// Usage: npm run seed:leetcode -- [--file data/ml.json] [--update] [--limit 50] [--difficulty easy] [--dry-run]
const fs = require('fs');
const path = require('path');
const { parseArgs } = require('util');
const mongoose = require('mongoose');

const { hideSecretsInOutput } = require('codedex-shared/server');

const { ATLAS_DB_URL } = require('../../src/config/server.config');
const { Problem, ProblemVersion } = require('../../src/models');
const { seedPlans } = require('../plans/seedPlans');
const sanitizeMarkdownContent = require('../../src/utils/markdownSanitizer');

const FOLDER = path.join(__dirname, '../..');

async function seed() {
    const { values: options } = parseArgs({
        options: { file: { type: 'string', default: 'data/leetcode.json' }, update: { type: 'boolean' }, limit: { type: 'string' }, difficulty: { type: 'string' }, 'dry-run': { type: 'boolean' } }
    });
    const limit = options.limit === undefined ? Infinity : Number(options.limit);
    if(!(limit > 0)) throw new Error('--limit has to be a positive number');
    if(options.difficulty && !['easy', 'medium', 'hard'].includes(options.difficulty)) throw new Error('--difficulty has to be easy, medium or hard');

    const problems = JSON.parse(fs.readFileSync(path.resolve(FOLDER, options.file), 'utf8'))
        .filter(problem => !options.difficulty || problem.difficulty === options.difficulty)
        .slice(0, limit)
        .map(problem => new Problem({ ...problem, status: 'published', description: sanitizeMarkdownContent(problem.description) }));
    for(const problem of problems) await problem.validate();

    const { host, pathname } = new URL(ATLAS_DB_URL);
    const target = `${host}${pathname}`;
    if(options['dry-run']) {
        console.log(`${problems.length} valid problems. Would add the new ones to ${target}${options.update ? ' and update the others' : ''}`);
        return;
    }

    await mongoose.connect(ATLAS_DB_URL);
    // From before problems had a status. The service does the same when it starts
    await Problem.updateMany({ status: { $exists: false } }, { status: 'published' });
    const titles = new Set(await Problem.distinct('title'));
    const slugs = new Set(await Problem.distinct('slug'));
    const added = problems.filter(problem => !titles.has(problem.title) && !slugs.has(problem.slug));
    await Problem.insertMany(added);
    console.log(`Added ${added.length} problems to ${target}, ${problems.length - added.length} were already there`);
    await addNumbers(problems);
    if(options.update) await update(problems.filter(problem => !added.includes(problem)));
    await seedPlans();
    await mongoose.disconnect();
}

/** Those that were imported before numbers were saved. Changes nothing else, so it is safe for all of them. */
async function addNumbers(problems) {
    const { modifiedCount } = await Problem.bulkWrite(problems.map(({ slug, number }) => (
        { updateOne: { filter: { slug, number: { $exists: false }, authorId: null }, update: { $set: { number } }, timestamps: false } }
    )));
    if(modifiedCount > 0) console.log(`Gave ${modifiedCount} of them their numbers`);
}

/** Leaves problems alone that weren't imported by this script, or that were changed in the panel. */
async function update(problems) {
    const existing = await Problem.find({ slug: { $in: problems.map(({ slug }) => slug) }, authorId: null, 'solutions.0': { $exists: false } }).select('slug latestVersion').lean();
    const changed = existing.filter(({ latestVersion }) => latestVersion > 1);
    const ids = new Map(existing.filter(problem => !changed.includes(problem)).map(({ slug, _id }) => [slug, _id]));
    // Made when one was opened in the panel, and again the next time
    await ProblemVersion.deleteMany({ problemId: { $in: [...ids.values()] } });
    const updates = problems.filter(({ slug }) => ids.has(slug)).map(({ slug, testCases, codeStubs, checker }) => ({
        updateOne: { filter: { _id: ids.get(slug) }, update: { $set: { testCases, codeStubs, ...(checker && { checker }) }, $unset: { latestVersion: 1, publishedVersion: 1 } } }
    }));
    if(updates.length > 0) await Problem.bulkWrite(updates);
    console.log(`Updated ${updates.length} of them`);
    if(changed.length > 0) console.log(`Left ${changed.length} alone, because they were changed in the admin panel: ${changed.map(({ slug }) => slug).join(', ')}`);
}

hideSecretsInOutput(); // an error can have the address of the database in it
seed().catch(error => {
    console.error(error);
    process.exit(1);
});
