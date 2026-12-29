const mongoose = require('mongoose');

/** An answer to a post, or a reply to such an answer. There are no deeper levels, so that both have pages. */
const commentSchema = new mongoose.Schema({
    postId: { type: mongoose.Schema.Types.ObjectId, required: true },
    // Missing for answers to the post itself
    parentId: { type: mongoose.Schema.Types.ObjectId, default: null },
    // These three are empty once it is deleted
    body: { type: String, default: '' },
    authorId: { type: String, default: '' },
    authorName: { type: String, default: '' },
    score: { type: Number, default: 0 },
    replyCount: { type: Number, default: 0 },
    isHidden: { type: Boolean, default: false },
    // Only stays for its replies
    isDeleted: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
    editedAt: Date
});
commentSchema.index({ postId: 1, parentId: 1, score: -1 });
commentSchema.index({ parentId: 1 });
commentSchema.index({ authorId: 1, createdAt: -1 });

module.exports = mongoose.model('Comment', commentSchema);
