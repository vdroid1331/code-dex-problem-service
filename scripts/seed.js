// Adds the sample problem to the database in ATLAS_DB_URL, or updates it if it is already there.
const mongoose = require('mongoose');

const { ATLAS_DB_URL } = require('../src/config/server.config');
const Problem = require('../src/models/problem.model');
const sanitizeMarkdownContent = require('../src/utils/markdownSanitizer');
const problem = require('./maximumSubarray');

async function seed() {
    await mongoose.connect(ATLAS_DB_URL);
    const saved = await Problem.findOneAndUpdate(
        { title: problem.title },
        { ...problem, description: sanitizeMarkdownContent(problem.description) },
        { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );
    console.log(`Seeded "${saved.title}" with id ${saved.id}`);
    await mongoose.disconnect();
}

seed().catch(error => {
    console.error(error);
    process.exit(1);
});
