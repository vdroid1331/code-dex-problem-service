const { NotFoundError } = require('codedex-shared/server');
const { isValidObjectId, Types } = require('mongoose');

const { Problem } = require('../models');
const { LISTED } = require('../utils/problemState');

class ProblemRepository {

    async getTags() {
        const tags = await Problem.distinct('tags', LISTED);
        // Problems from before tags existed add a null
        return tags.filter(Boolean).sort((a, b) => a.localeCompare(b));
    }

    /** [{ name, count }] of the "tags" or "companies" of problems, those with the most problems first. */
    async count(field) {
        const counts = await Problem.aggregate([
            { $match: LISTED }, { $unwind: `$${field}` }, { $group: { _id: `$${field}`, count: { $sum: 1 } } }, { $sort: { count: -1, _id: 1 } }
        ]);
        return counts.map(({ _id, count }) => ({ name: _id, count }));
    }

    /** Listed problems that match, picked at random. */
    async pick(filter, count) {
        return Problem.aggregate([
            { $match: { $and: [LISTED, { 'testCases.0': { $exists: true } }, filter] } }, { $sample: { size: count } },
            { $project: { title: 1, slug: 1, difficulty: 1 } }
        ]);
    }

    /** By number, after those without one. Only what a list shows. Statements, stubs and tests come with getProblem. */
    async getProblems(filter, { skip, limit }) {
        const [problems, total] = await Promise.all([
            Problem.find(filter).select('number title slug difficulty').sort({ number: 1, _id: 1 }).skip(skip).limit(limit).lean(),
            Problem.countDocuments(filter)
        ]);
        return { problems, total };
    }

    /** Those of these ids that match, in no particular order. */
    async getSummaries(ids, filter) {
        return Problem.find({ $and: [{ _id: { $in: ids } }, filter] }).select('number title slug difficulty').lean();
    }

    /** For example { easy: 3, hard: 1 }. Of all problems, or of those with these ids. */
    async countByDifficulty(ids) {
        // Unlike find, aggregate doesn't turn text into ids
        const match = ids ? [{ $match: { ...LISTED, _id: { $in: ids.filter(id => isValidObjectId(id)).map(id => new Types.ObjectId(id)) } } }] : [{ $match: LISTED }];
        const counts = await Problem.aggregate([...match, { $group: { _id: '$difficulty', count: { $sum: 1 } } }]);
        return Object.fromEntries(counts.map(({ _id, count }) => [_id, count]));
    }

    async getProblem(id) {
        const problem = isValidObjectId(id) ? await Problem.findById(id) : null;
        if(!problem) {
            throw new NotFoundError("Problem", id);
        }
        return problem;
    } 

    async publishReserved(ids) {
        await Problem.updateMany({ _id: { $in: ids }, status: 'reserved' }, { status: 'published' });
    }

    async getProblemBySlug(slug) {
        const problem = await Problem.findOne({ slug });
        if(!problem) {
            throw new NotFoundError("Problem", slug);
        }
        return problem;
    }
}

module.exports = ProblemRepository;
