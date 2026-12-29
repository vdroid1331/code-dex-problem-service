const { isValidObjectId } = require('mongoose');

const { ProblemList } = require('../models');

class ProblemListRepository {

    get(id) {
        return isValidObjectId(id) ? ProblemList.findById(id).lean() : null;
    }

    async list(filter, { skip, limit }) {
        const [lists, total] = await Promise.all([
            ProblemList.find(filter).sort({ updatedAt: -1, _id: 1 }).skip(skip).limit(limit).lean(),
            ProblemList.countDocuments(filter)
        ]);
        return { lists, total };
    }

    countOf(ownerId) {
        return ProblemList.countDocuments({ ownerId });
    }

    async create(list) {
        return (await ProblemList.create(list)).toObject();
    }

    /** Returns null if somebody else changed it since `version`. */
    update(id, version, changes) {
        return ProblemList.findOneAndUpdate({ _id: id, version }, { $set: changes, $inc: { version: 1 } }, { returnDocument: 'after', runValidators: true }).lean();
    }

    async delete(id) {
        await ProblemList.deleteOne({ _id: id });
    }
}

module.exports = ProblemListRepository;
