const { MyProblem } = require('../models');

const HAS_NOTE = { noteUpdatedAt: { $exists: true } };

class MyProblemRepository {

    get(userId, problemId) {
        return MyProblem.findOne({ userId, problemId }).lean();
    }

    async #update(userId, problemId, update) {
        const filter = { userId, problemId };
        const options = { upsert: true, runValidators: true };
        try {
            await MyProblem.updateOne(filter, update, options);
        } catch(error) {
            if(error.code !== 11000) throw error;
            await MyProblem.updateOne(filter, update, options); // two at once made it: now it is there
        }
    }

    saveNote(userId, problemId, note) {
        return note
            ? this.#update(userId, problemId, { $set: { note, noteUpdatedAt: new Date() } })
            : MyProblem.updateOne({ userId, problemId }, { $unset: { note: 1, noteUpdatedAt: 1 } });
    }

    saveBookmark(userId, problemId, isBookmarked) {
        return isBookmarked
            ? this.#update(userId, problemId, { $set: { bookmarkedAt: new Date() } })
            : MyProblem.updateOne({ userId, problemId }, { $unset: { bookmarkedAt: 1 } });
    }

    saveTicked(userId, problemId, ticked) {
        return ticked.length > 0
            ? this.#update(userId, problemId, { $set: { ticked } })
            : MyProblem.updateOne({ userId, problemId }, { $unset: { ticked: 1 } });
    }

    countBookmarks(userId) {
        return MyProblem.countDocuments({ userId, bookmarkedAt: { $exists: true } });
    }

    async getBookmarks(userId) {
        return (await MyProblem.find({ userId, bookmarkedAt: { $exists: true } }).select('problemId').lean()).map(({ problemId }) => problemId);
    }

    async listNotes(userId, { skip, limit }) {
        const filter = { userId, ...HAS_NOTE };
        const [notes, total] = await Promise.all([
            MyProblem.find(filter).sort({ noteUpdatedAt: -1, _id: 1 }).skip(skip).limit(limit).lean(),
            MyProblem.countDocuments(filter)
        ]);
        return { notes, total };
    }
}

module.exports = MyProblemRepository;
