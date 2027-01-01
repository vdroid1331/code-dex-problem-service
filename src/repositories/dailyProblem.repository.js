const { DailyProblem, Problem } = require('../models');
const { CODE, GENERAL, LISTED } = require('../utils/problemState');

const DUPLICATE = 11000;

class DailyProblemRepository {

    async get(date) {
        return (await DailyProblem.findById(date).lean())?.problemId;
    }

    /** The published problem that wasn't the daily one for the longest time, and that everybody can solve with code. Undefined if there is none. */
    async findNext() {
        const [next] = await Problem.aggregate([
            { $match: { ...LISTED, ...CODE, ...GENERAL } },
            { $lookup: {
                from: DailyProblem.collection.name, localField: '_id', foreignField: 'problemId',
                pipeline: [{ $sort: { _id: -1 } }, { $limit: 1 }], as: 'used'
            } },
            // Missing sorts first. Among those, any
            { $project: { lastUsed: { $first: '$used._id' }, random: { $rand: {} } } },
            { $sort: { lastUsed: 1, random: 1 } },
            { $limit: 1 }
        ]);
        return next?._id;
    }

    /** If another request was faster, its choice stays. Returns the one that counts. */
    async choose(date, problemId) {
        try {
            await DailyProblem.create({ _id: date, problemId });
        } catch(error) {
            if(error.code !== DUPLICATE) throw error;
        }
        return this.get(date);
    }

    /** For when the chosen one was archived during the day. */
    async replace(date, before, problemId) {
        await DailyProblem.updateOne({ _id: date, problemId: before }, { problemId });
        return this.get(date);
    }
}

module.exports = DailyProblemRepository;
