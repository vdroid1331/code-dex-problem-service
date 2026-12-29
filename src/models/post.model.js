const { LANGUAGES, POST_KINDS } = require('codedex-shared/contracts');
const mongoose = require('mongoose');

/** What a user wrote about a problem, or in general. */
const postSchema = new mongoose.Schema({
    kind: { type: String, enum: POST_KINDS, required: true },
    problemId: mongoose.Schema.Types.ObjectId,
    title: { type: String, required: true },
    body: { type: String, required: true },
    language: { type: String, enum: LANGUAGES },
    authorId: { type: String, required: true },
    authorName: { type: String, required: true },
    score: { type: Number, default: 0 },
    commentCount: { type: Number, default: 0 },
    // By a moderator
    isHidden: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
    editedAt: Date,
    activeAt: { type: Date, default: Date.now }
});
postSchema.index({ isHidden: 1, activeAt: -1 });
postSchema.index({ isHidden: 1, createdAt: -1 });
postSchema.index({ isHidden: 1, score: -1 });
postSchema.index({ problemId: 1, activeAt: -1 });
postSchema.index({ authorId: 1, createdAt: -1 });

module.exports = mongoose.model('Post', postSchema);
