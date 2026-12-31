const mongoose = require('mongoose');

const recentSchema = new mongoose.Schema({
    company: String,
    asOf: { type: String, required: true },
    reported: { type: Number, required: true },
    patterns: [{ _id: false, topic: String, share: Number, before: Number }]
}, { _id: false });

/** Problems in an order that somebody chose. With sections, it is a study plan. */
const problemListSchema = new mongoose.Schema({
    // Lists that came with CodeDex have no owner
    ownerId: String,
    ownerName: String,
    title: { type: String, required: true },
    description: { type: String, default: '' },
    isPublic: { type: Boolean, default: false },
    isCurated: { type: Boolean, default: false },
    // By a moderator
    isHidden: { type: Boolean, default: false },
    items: [{ _id: false, problemId: { type: mongoose.Schema.Types.ObjectId, required: true }, section: String }],
    // Slugs on LeetCode of what a plan in scripts/plans has, but CodeDex doesn't
    missing: { type: [{ _id: false, slug: String, section: String }], default: undefined },
    // Only for plans of what was asked lately, which scripts/plans/makeRecent.js makes
    recent: recentSchema,
    // Goes up with every change, so that nobody overwrites a newer one
    version: { type: Number, default: 1 }
}, { timestamps: true });
problemListSchema.index({ ownerId: 1, updatedAt: -1 });
problemListSchema.index({ isPublic: 1, isCurated: 1, updatedAt: -1 });

module.exports = mongoose.model('ProblemList', problemListSchema);
