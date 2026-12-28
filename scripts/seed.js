// Adds the problems in scripts/problems to the database in ATLAS_DB_URL.
// Usage: npm run seed [-- --only-new]
// Problems that are already there are updated, or left alone with --only-new.
const mongoose = require('mongoose');

const { ATLAS_DB_URL } = require('../src/config/server.config');
const Problem = require('../src/models/problem.model');
const sanitizeMarkdownContent = require('../src/utils/markdownSanitizer');
const problems = require('./problems');

async function seed() {
    const onlyNew = process.argv.includes('--only-new');
    await mongoose.connect(ATLAS_DB_URL);
    for(const { problem } of problems) {
        const { title } = problem;
        if(onlyNew && await Problem.exists({ title })) continue;
        const saved = await Problem.findOneAndUpdate(
            { title },
            { ...problem, description: sanitizeMarkdownContent(problem.description) },
            { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true }
        );
        console.log(`Seeded "${title}" with id ${saved.id}`);
    }
    await mongoose.disconnect();
}

seed().catch(error => {
    console.error(error);
    process.exit(1);
});
