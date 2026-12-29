// Adds the problems in scripts/problems to the database in ATLAS_DB_URL.
// Usage: npm run seed [-- --only-new]
// Problems that are already there are updated, or left alone with --only-new.
const mongoose = require('mongoose');

const { ATLAS_DB_URL } = require('../src/config/server.config');
const { Problem, ProblemVersion } = require('../src/models');
const sanitizeMarkdownContent = require('../src/utils/markdownSanitizer');
const problems = require('./problems');

async function seed() {
    const onlyNew = process.argv.includes('--only-new');
    await mongoose.connect(ATLAS_DB_URL);
    for(const { problem, solutions } of problems) {
        const { title } = problem;
        const existing = await Problem.findOne({ title }).select('latestVersion');
        if(onlyNew && existing) continue;
        if(existing?.latestVersion > 1) {
            console.log(`Left "${title}" alone, because it was changed in the admin panel`);
            continue;
        }
        // Made when it was opened in the panel, and again the next time
        if(existing) await ProblemVersion.deleteMany({ problemId: existing._id });
        const saved = await Problem.findOneAndUpdate(
            { title },
            {
                ...problem,
                description: sanitizeMarkdownContent(problem.description),
                solutions: Object.entries(solutions).map(([language, code]) => ({ language, code })),
                status: 'published',
                $unset: { latestVersion: 1, publishedVersion: 1 }
            },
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
