const fs = require('fs');
const path = require('path');

const { Problem, ProblemList } = require('../../src/models');
const { readLearnFiles } = require('../../src/utils/learnFiles');
const { makeLoopPlans } = require('./loopPlans');

/** A title, a line about it, and sections with one slug per line. The README of the service has an example. */
function parsePlan(text) {
    const [head, ...sections] = text.trim().split(/^## /m);
    const [title, ...description] = head.trim().split('\n');
    return {
        title: title.replace(/^# /, ''),
        description: description.join('\n').trim(),
        items: sections.flatMap(section => {
            const [name, ...slugs] = section.trim().split('\n');
            return slugs.map(slug => ({ slug: slug.trim(), section: name.trim() })).filter(({ slug }) => slug);
        })
    };
}

/** Of what companies asked lately. makeRecent.js writes the file. */
const readRecentPlans = () => JSON.parse(fs.readFileSync(path.join(__dirname, 'recent.json'), 'utf8'))
    .map(({ sections, ...plan }) => ({ ...plan, items: Object.entries(sections).flatMap(([section, slugs]) => slugs.map(slug => ({ slug, section }))) }));

/** In the order of their file names, which is also the order on the page. Those of interview loops are made from the others. */
function readPlans() {
    const plans = [...fs.readdirSync(__dirname).filter(file => file.endsWith('.md')).sort()
        .map(file => parsePlan(fs.readFileSync(path.join(__dirname, file), 'utf8'))), ...readRecentPlans()];
    return [...plans, ...makeLoopPlans(readLearnFiles().loops, plans)];
}

/**
 * Adds plans of well-known problems, and brings those up to date that nobody has changed in the panel.
 * Most need the problems of scripts/leetcode: a plan is left out if less than half of its problems are here.
 */
async function seedPlans(plans = readPlans()) {
    const slugs = plans.flatMap(({ items }) => items.map(({ slug }) => slug));
    const problems = await Problem.find({ slug: { $in: slugs }, status: 'published' }).select('slug').lean();
    const ids = new Map(problems.map(({ slug, _id }) => [slug, _id]));
    const now = Date.now();
    const leftOut = [];
    for(const [i, { title, description, items, recent }] of plans.entries()) {
        const here = items.filter(({ slug }) => ids.has(slug)).map(({ slug, section }) => ({ problemId: ids.get(slug), section }));
        if(here.length * 2 < items.length) {
            leftOut.push(title);
            continue;
        }
        const contents = { description, items: here, missing: items.filter(({ slug }) => !ids.has(slug)), ...(recent && { recent }) };
        const existing = await ProblemList.findOne({ title, ownerId: { $exists: false } }).select('version').lean();
        if(!existing) {
            // The first one is the newest, so it is shown first
            const at = new Date(now - i * 1000);
            await new ProblemList({ title, ...contents, isPublic: true, isCurated: true, createdAt: at, updatedAt: at }).save({ timestamps: false });
            console.log(`Seeded the plan "${title}" with ${here.length} of ${items.length} problems`);
        } else if(existing.version === 1) {
            const { modifiedCount } = await ProblemList.updateOne({ _id: existing._id, version: 1 }, { $set: contents }, { timestamps: false });
            if(modifiedCount > 0) console.log(`Updated the plan "${title}", which has ${here.length} of ${items.length} problems now`);
        }
    }
    if(leftOut.length > 0) console.log(`Left out ${leftOut.length} plans, because most of their problems aren't here: ${leftOut.join(', ')}. See scripts/leetcode/README.md`);
}

module.exports = { parsePlan, readPlans, seedPlans };
