const mongoose = require('mongoose');

/** One state of a problem as it was written in the panel. Only its validation ever changes. */
const problemVersionSchema = new mongoose.Schema({
    problemId: { type: mongoose.Schema.Types.ObjectId, required: true },
    number: { type: Number, required: true },
    actorId: { type: String, required: true },
    /** What was done, such as "save" */
    action: { type: String, required: true },
    /** A ProblemContent of codedex-shared */
    content: { type: mongoose.Schema.Types.Mixed, required: true },
    /** The id of a test set. Versions with the same tests share it */
    testsHash: { type: String, required: true },
    testStats: { count: Number, samples: Number, bytes: Number },
    /** Of what the judge uses. Versions with the same one share their validation */
    judgingHash: { type: String, required: true },
    /** A ProblemValidation of codedex-shared */
    validation: mongoose.Schema.Types.Mixed
}, { timestamps: { createdAt: true, updatedAt: false }, minimize: false });

problemVersionSchema.index({ problemId: 1, number: -1 }, { unique: true });

module.exports = mongoose.model('ProblemVersion', problemVersionSchema);
