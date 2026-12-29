const { Embedding, Problem } = require('../models');
const { LISTED } = require('../utils/problemState');

class EmbeddingRepository {

    /** Listed problems without a vector of this model, or that have changed since. */
    async getOutdated(model, limit) {
        return Problem.aggregate([
            { $match: LISTED },
            { $lookup: { from: Embedding.collection.name, localField: '_id', foreignField: '_id', as: 'known', pipeline: [{ $project: { modelName: 1, hash: 1, problemUpdatedAt: 1 } }] } },
            { $set: { known: { $first: '$known' } } },
            { $match: { $expr: { $or: [{ $ne: ['$known.modelName', model] }, { $ne: [{ $ifNull: ['$known.problemUpdatedAt', null] }, { $ifNull: ['$updatedAt', null] }] }] } } },
            { $limit: limit },
            { $project: { title: 1, description: 1, updatedAt: 1, known: 1 } }
        ]);
    }

    async save(items) {
        await Embedding.bulkWrite(items.map(({ problemId, ...fields }) => ({ updateOne: { filter: { _id: problemId }, update: { $set: fields }, upsert: true } })));
    }

    /** Their text is still the same. */
    async markSeen(problems) {
        await Embedding.bulkWrite(problems.map(({ _id, updatedAt }) => ({ updateOne: { filter: { _id }, update: { $set: { problemUpdatedAt: updatedAt } } } })));
    }

    /** The texts of listed problems, for a check when their vectors arrive. */
    async getTexts(ids) {
        return Problem.find({ _id: { $in: ids }, ...LISTED }).select('title description updatedAt').lean();
    }

    /** All listed problems with what makes them alike. Those without a vector only have tags. */
    async getAll() {
        const [problems, embeddings] = await Promise.all([Problem.find(LISTED).select('tags').lean(), Embedding.find().select('modelName vector').lean()]);
        const known = new Map(embeddings.map(embedding => [String(embedding._id), embedding]));
        return problems.map(({ _id, tags }) => {
            const id = String(_id);
            const { modelName: model, vector } = known.get(id) ?? {};
            return { id, tags: new Set((tags ?? []).filter(Boolean)), ...(vector && { model, vector: toNumbers(vector) }) };
        });
    }
}

/** Copied, because the bytes from the database can start anywhere. */
const toNumbers = ({ buffer: bytes }) => new Float32Array(Uint8Array.from(bytes).buffer);

module.exports = EmbeddingRepository;
