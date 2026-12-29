const mongoose = require('mongoose');

/** From a moderator to a user, who sees it until they say that they have read it. */
const warningSchema = new mongoose.Schema({
    userId: { type: String, required: true },
    text: { type: String, required: true },
    // The beginning of what it is about
    about: String,
    createdAt: { type: Date, default: Date.now },
    seenAt: { type: Date, default: null }
});
warningSchema.index({ userId: 1, seenAt: 1, createdAt: 1 });

module.exports = mongoose.model('Warning', warningSchema);
