const { LearnProgress } = require('../models');

class LearnProgressRepository {

    async get(userId) {
        const { read = [], known = [] } = await LearnProgress.findOne({ userId }).lean() ?? {};
        return { read: new Set(read), known: new Set(known) };
    }

    /** `field` is "read" or "known". */
    async set(userId, field, value, isIn) {
        await LearnProgress.updateOne({ userId }, isIn ? { $addToSet: { [field]: value } } : { $pull: { [field]: value } }, { upsert: isIn });
    }
}

module.exports = LearnProgressRepository;
