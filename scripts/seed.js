// Adds the problems and the study plans in scripts/problems, the questions in scripts/questions, scripts/systems, scripts/hr, scripts/tables, scripts/backend and scripts/frontend, and the plans in scripts/plans, to the database in ATLAS_DB_URL.
// Usage: npm run seed [-- --only-new]
// Problems that are already there are updated. With --only-new, only if they lack a language or their companies.
const mongoose = require('mongoose');

const { hideSecretsInOutput } = require('codedex-shared/server');

const { ATLAS_DB_URL } = require('../src/config/server.config');
const { Problem, ProblemList, ProblemVersion } = require('../src/models');
const sanitizeMarkdownContent = require('../src/utils/markdownSanitizer');
const { seedPlans } = require('./plans/seedPlans');
const backend = require('./backend');
const frontend = require('./frontend');
const hr = require('./hr');
const problems = require('./problems');
const studyPlans = require('./problems/studyPlan');
const questions = require('./questions');
const systems = require('./systems');
const tables = require('./tables');

hideSecretsInOutput(); // an error can have the address of the database in it

const PARALLEL = 10; // a database in the cloud takes a while to answer

async function seed() {
    const onlyNew = process.argv.includes('--only-new');
    await mongoose.connect(ATLAS_DB_URL);
    const queue = [...problems, ...questions, ...systems, ...hr, ...tables, ...backend, ...frontend];
    await Promise.all(Array.from({ length: PARALLEL }, async () => {
        for(let next; (next = queue.shift()); ) await seedProblem(next, onlyNew);
    }));
    for(const plan of studyPlans) await seedStudyPlan(plan);
    await seedPlans();
    await mongoose.disconnect();
}

async function seedProblem({ problem, solutions }, onlyNew) {
    const { title, number } = problem;
    // Those that were added before our own problems had numbers. Also if they were changed in the admin panel
    await Problem.updateOne({ title, authorId: null, number: { $exists: false } }, { number }, { timestamps: false });
    const existing = await Problem.findOne({ title }).select('latestVersion status companies codeStubs.language');
    const lacksLanguage = problem.codeStubs.some(({ language }) => !existing?.codeStubs.some(stub => stub.language === language));
    const lacksCompanies = problem.companies.length > 0 && !existing?.companies.length;
    if(onlyNew && existing && (existing.status !== 'published' || !(lacksLanguage || lacksCompanies))) return;
    if(existing?.latestVersion > 1) {
        if(!onlyNew) console.log(`Left "${title}" alone, because it was changed in the admin panel`);
        return;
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

/** Only once, because admins can change it. */
async function seedStudyPlan({ sections, ...list }) {
    if(await ProblemList.exists({ title: list.title, ownerId: { $exists: false } })) return;
    const seeded = await Problem.find({ slug: { $in: Object.values(sections).flat() } }).select('slug');
    const items = Object.entries(sections).flatMap(([section, slugs]) => slugs.flatMap(slug => {
        const problem = seeded.find(problem => problem.slug === slug);
        return problem ? [{ problemId: problem._id, section }] : [];
    }));
    await ProblemList.create({ ...list, items, isPublic: true, isCurated: true });
    console.log(`Seeded the list "${list.title}"`);
}

seed().catch(error => {
    console.error(error);
    process.exit(1);
});
