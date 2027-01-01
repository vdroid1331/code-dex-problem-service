const { NotFoundError } = require('codedex-shared/server');
const { isValidObjectId, Types } = require('mongoose');

const { Problem } = require('../models');
const { CODE, LISTED } = require('../utils/problemState');
const { withNextNumber } = require('./nextNumber');

const SUMMARY = 'number title slug difficulty kind';
const toIds = ids => ids.filter(id => isValidObjectId(id)).map(id => new Types.ObjectId(id));
const BY_NUMBER = { field: 'number', direction: 1 };

// With the id, so that the order is always the same
const toOrder = ({ field, direction }) => ({ [field]: direction, _id: direction });

/** Matches what comes after a problem in this order, or before it for a `step` of -1. */
function beyond(problem, { field, direction }, step) {
    const operator = direction * step > 0 ? '$gt' : '$lt';
    return { $or: [{ [field]: { [operator]: problem[field] } }, { [field]: problem[field], _id: { [operator]: problem._id } }] };
}

class ProblemRepository {

    async getTags() {
        const tags = await Problem.distinct('tags', LISTED);
        // Problems from before tags existed add a null
        return tags.filter(Boolean).sort((a, b) => a.localeCompare(b));
    }

    /** [{ name, count }] of the "tags" or "companies" of problems, those with the most problems first. */
    async countValues(field, filter) {
        const counts = await Problem.aggregate([
            { $match: { ...LISTED, ...filter } }, { $unwind: `$${field}` }, { $group: { _id: `$${field}`, count: { $sum: 1 } } }, { $sort: { count: -1, _id: 1 } }
        ]);
        return counts.map(({ _id, count }) => ({ name: _id, count }));
    }

    /** Listed problems that match, picked at random. */
    async pick(filter, count) {
        return Problem.aggregate([
            { $match: { $and: [LISTED, filter] } }, { $sample: { size: count } },
            { $project: { title: 1, slug: 1, difficulty: 1 } }
        ]);
    }

    /** The ids of `count` problems that match, at random. If there are too few, also solved ones. `among` are the only ones that can be taken. */
    async pickIds({ filter, among, count, solved, exclude }) {
        const known = toIds(solved);
        const pick = async (ids, count) => count === 0 ? [] : Problem.aggregate([
            { $match: { $and: [filter, { _id: ids }, { _id: { $nin: toIds(exclude) } }, ...(among ? [{ _id: { $in: toIds(among) } }] : [])] } }, { $sample: { size: count } }, { $project: { _id: 1 } }
        ]);
        const fresh = await pick({ $nin: known }, count);
        return [...fresh, ...await pick({ $in: known }, count - fresh.length)].map(({ _id }) => String(_id));
    }

    /** With everything, in no particular order. */
    async getMany(ids) {
        return Problem.find({ _id: { $in: ids } }).lean();
    }

    /** By number, unless `sort` says something else. Only what a list shows. Statements, stubs and tests come with getProblem. */
    async getProblems(filter, { skip, limit, sort = BY_NUMBER }) {
        const [problems, total] = await Promise.all([
            Problem.find(filter).select(SUMMARY).sort(toOrder(sort)).skip(skip).limit(limit).lean(),
            Problem.countDocuments(filter)
        ]);
        return { problems, total };
    }

    async count(filter) {
        return Problem.countDocuments(filter);
    }

    /** How many of those that match come before this problem, which doesn't have to match itself. */
    async countBefore(filter, problem, sort = BY_NUMBER) {
        return Problem.countDocuments({ $and: [filter, beyond(problem, sort, -1)] });
    }

    /** The one that follows this problem among those that match, or the one before it for a `step` of -1. */
    async getNext(filter, problem, sort = BY_NUMBER, step = 1) {
        const order = toOrder({ ...sort, direction: sort.direction * step });
        return Problem.findOne({ $and: [filter, beyond(problem, sort, step)] }).select(SUMMARY).sort(order).lean();
    }

    /** Those of these ids that match, in no particular order. */
    async getSummaries(ids, filter) {
        return Problem.find({ $and: [{ _id: { $in: ids } }, filter] }).select(SUMMARY).lean();
    }

    /** Listed ones with these slugs, in no particular order. */
    async getSummariesBySlug(slugs) {
        return slugs.length === 0 ? [] : Problem.find({ $and: [{ slug: { $in: slugs } }, LISTED] }).select(SUMMARY).lean();
    }

    /** For example { easy: 3, hard: 1 }. Of all problems with code, or of those with these ids. */
    async countByDifficulty(ids) {
        // Unlike find, aggregate doesn't turn text into ids
        const counts = await Problem.aggregate([{ $match: { ...LISTED, ...CODE, ...(ids && { _id: { $in: toIds(ids) } }) } }, { $group: { _id: '$difficulty', count: { $sum: 1 } } }]);
        return Object.fromEntries(counts.map(({ _id, count }) => [_id, count]));
    }

    async getProblem(id) {
        const problem = isValidObjectId(id) ? await Problem.findById(id) : null;
        if(!problem) {
            throw new NotFoundError("Problem", id);
        }
        return problem;
    } 

    /** One after the other, so that their numbers have the same order. If it fails on the way, it can be called again. */
    async publishReserved(ids) {
        for(const _id of ids) {
            // Those from before this rule have a number already
            const { matchedCount } = await Problem.updateOne({ _id, status: 'reserved', number: { $exists: true } }, { status: 'published' });
            if(matchedCount === 0) await withNextNumber(number => Problem.updateOne({ _id, status: 'reserved', number: { $exists: false } }, { status: 'published', number }));
        }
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
