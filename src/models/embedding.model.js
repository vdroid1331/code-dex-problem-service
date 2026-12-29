const mongoose = require('mongoose');

/** Where the text of a problem lies among all others. The id is that of the problem. */
const embeddingSchema = new mongoose.Schema({
    _id: mongoose.Schema.Types.ObjectId,
    /** Vectors of different models can't be compared */
    modelName: { type: String, required: true },
    /** Of the text, see toText in similarProblem.service.js */
    hash: { type: String, required: true },
    /** When the problem was last seen with this text */
    problemUpdatedAt: Date,
    /** 32-bit numbers, which take a fifth of the space of an array */
    vector: { type: Buffer, required: true }
});

module.exports = mongoose.model('Embedding', embeddingSchema);
