const mongoose = require('mongoose');

/** The id is made of both, so nobody can vote twice. */
const voteSchema = new mongoose.Schema({
    _id: { type: String, required: true },
    // A comment's post, to delete them together
    postId: { type: mongoose.Schema.Types.ObjectId, required: true },
    value: { type: Number, enum: [-1, 1], required: true }
});
voteSchema.index({ postId: 1 });

module.exports = mongoose.model('Vote', voteSchema);
