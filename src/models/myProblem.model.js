const { MAX_NOTE_LENGTH } = require('codedex-shared/contracts');
const mongoose = require('mongoose');

/** What a user keeps about a problem. Nobody else can read it. */
const myProblemSchema = new mongoose.Schema({
    userId: { type: String, required: true },
    problemId: { type: mongoose.Schema.Types.ObjectId, required: true },
    bookmarkedAt: Date,
    note: { type: String, maxlength: MAX_NOTE_LENGTH },
    noteUpdatedAt: Date,
    // The points of the problem's checklist, by their number
    ticked: { type: [Number], default: undefined }
});
myProblemSchema.index({ userId: 1, problemId: 1 }, { unique: true });
myProblemSchema.index({ userId: 1, noteUpdatedAt: -1 });

module.exports = mongoose.model('MyProblem', myProblemSchema);
