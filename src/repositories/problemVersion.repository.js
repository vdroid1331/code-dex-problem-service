const { createHash } = require('crypto');

const { BadRequestError, ConflictError, NotFoundError } = require('codedex-shared/server');
const { Types } = require('mongoose');

const { Problem, ProblemVersion, TestSet } = require('../models');
const { DUPLICATE_KEY, withNextNumber } = require('./nextNumber');

const hash = data => createHash('sha256').update(JSON.stringify(data)).digest('hex');

const slugTaken = slug => new BadRequestError(`Another problem already has the slug ${slug}`, { field: 'slug' });

class ProblemVersionRepository {

    async listProblems(filter, { skip, limit }) {
        const [problems, total] = await Promise.all([
            Problem.find(filter).select('number title slug difficulty kind status authorId latestVersion publishedVersion updatedAt')
                .sort({ updatedAt: -1, _id: 1 }).skip(skip).limit(limit).lean(),
            Problem.countDocuments(filter)
        ]);
        return { problems, total };
    }

    async checkSlugIsFree(slug, exceptId) {
        if(await Problem.exists({ slug, _id: { $ne: exceptId } })) throw slugTaken(slug);
    }

    newId() {
        return new Types.ObjectId();
    }

    /** Those of these titles that a problem has already. */
    async findTitles(titles) {
        return new Set((await Problem.find({ title: { $in: titles } }).select('title').lean()).map(({ title }) => title));
    }

    async createProblem(id, { kind, title, slug, difficulty, description, tags }, authorId) {
        try {
            return await Problem.create({ _id: id, kind, title, slug, difficulty, description, tags, authorId, status: 'draft' });
        } catch(error) {
            if(error.code === DUPLICATE_KEY && error.keyPattern?.slug) throw slugTaken(slug);
            throw error;
        }
    }

    /** For public problems from the admin panel that are older than their numbers. */
    async addMissingNumbers() {
        const problems = await Problem.find({ number: { $exists: false }, authorId: { $type: 'string' }, publishedVersion: { $exists: true }, status: { $ne: 'reserved' } }).select('_id').sort({ _id: 1 }).lean();
        for(const { _id } of problems) {
            await withNextNumber(number => Problem.updateOne({ _id, number: { $exists: false } }, { number }, { timestamps: false }));
        }
    }

    /**
     * Throws a ConflictError if this problem already has a version with this number.
     * A validation with a judgingHash is only kept if that is still the same.
     */
    async addVersion({ problemId, number, actorId, action, content, tests, validation }) {
        const testsHash = await this.#saveTests(tests);
        const judgingHash = hash([testsHash, content.checker, content.limits, content.solutions,
            content.codeStubs.map(({ language, startSnippet, endSnippet }) => [language, startSnippet, endSnippet])]);
        const testStats = {
            count: tests.length,
            samples: tests.filter(({ isSample }) => isSample).length,
            bytes: tests.reduce((sum, { input, output }) => sum + Buffer.byteLength(input) + Buffer.byteLength(output), 0)
        };
        try {
            return await ProblemVersion.create({
                problemId, number, actorId, action, content, testsHash, testStats, judgingHash,
                validation: [undefined, judgingHash].includes(validation?.judgingHash) ? validation?.value : undefined
            });
        } catch(error) {
            if(error.code === DUPLICATE_KEY) throw new ConflictError('Somebody else changed this problem in the meantime. Load it again to go on.');
            throw error;
        }
    }

    async #saveTests(tests) {
        const id = hash(tests);
        await TestSet.updateOne({ _id: id }, { $setOnInsert: { tests } }, { upsert: true });
        return id;
    }

    async getTests(testsHash) {
        const set = await TestSet.findById(testsHash).lean();
        if(!set) throw new NotFoundError('Tests', testsHash);
        return set.tests;
    }

    getLatest(problemId) {
        return ProblemVersion.findOne({ problemId }).sort({ number: -1 });
    }

    async getVersion(problemId, number) {
        const version = await ProblemVersion.findOne({ problemId, number });
        if(!version) throw new NotFoundError('Version', number);
        return version;
    }

    async listVersions(problemId, { skip, limit }) {
        const [versions, total] = await Promise.all([
            ProblemVersion.find({ problemId }).select('number actorId action createdAt').sort({ number: -1 }).skip(skip).limit(limit),
            ProblemVersion.countDocuments({ problemId })
        ]);
        return { versions, total };
    }

    async updateProblem(id, fields) {
        try {
            await Problem.updateOne({ _id: id }, fields);
        } catch(error) {
            if(error.code === DUPLICATE_KEY) throw slugTaken(fields.slug);
            throw error;
        }
    }

    /** One write, so users never see half of a new version. Gives the problem a number if it has none: it is only now that users can see it. */
    async publishProblem(id, fields) {
        try {
            const { matchedCount } = await Problem.updateOne({ _id: id, number: { $exists: true } }, fields);
            if(matchedCount === 0) await withNextNumber(number => Problem.updateOne({ _id: id, number: { $exists: false } }, { ...fields, number }));
        } catch(error) {
            if(error.code === DUPLICATE_KEY && error.keyPattern?.slug) throw slugTaken(fields.slug);
            throw error;
        }
    }

    async startValidation(versionId, validation) {
        await ProblemVersion.updateOne({ _id: versionId }, { validation });
    }

    /** Adds the result for one language, in every version that shares this validation. Returns false if there was one already. */
    async saveValidationResult(problemId, validationId, { language, ...result }) {
        const fields = Object.fromEntries(Object.entries(result).map(([name, value]) => [`validation.results.$[item].${name}`, value]));
        const { modifiedCount } = await ProblemVersion.updateMany(
            { problemId, 'validation.id': validationId },
            { $set: fields },
            { arrayFilters: [{ 'item.language': language, 'item.verdict': { $exists: false } }] }
        );
        return modifiedCount > 0;
    }
}

module.exports = ProblemVersionRepository;
