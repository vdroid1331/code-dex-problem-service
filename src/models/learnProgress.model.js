const mongoose = require('mongoose');

/** What a user has read, and which steps of roadmaps they know already. Problems they have solved are in the submission service. */
const learnProgressSchema = new mongoose.Schema({
    userId: { type: String, required: true, unique: true },
    // Slugs of articles
    read: [String],
    // "roadmap/step"
    known: [String]
});

module.exports = mongoose.model('LearnProgress', learnProgressSchema);
