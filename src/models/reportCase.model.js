const { REPORT_DECISIONS, REPORT_REASONS, REPORT_STATUSES } = require('codedex-shared/contracts');
const mongoose = require('mongoose');

/** All reports about one post or comment. It keeps the text, because the author can change or delete it. */
const reportCaseSchema = new mongoose.Schema({
    // Of the post or comment
    _id: mongoose.Schema.Types.ObjectId,
    type: { type: String, enum: ['post', 'comment'], required: true },
    postId: { type: mongoose.Schema.Types.ObjectId, required: true },
    authorId: { type: String, required: true },
    authorName: { type: String, required: true },
    title: String,
    body: String,
    status: { type: String, enum: REPORT_STATUSES, default: 'open' },
    count: Number,
    // The latest ones
    reports: [{ _id: false, userName: String, reason: { type: String, enum: REPORT_REASONS }, text: String, at: Date }],
    // Everyone who ever did, so that nobody can do it again
    reporterIds: [String],
    reportedAt: Date,
    decision: { type: String, enum: REPORT_DECISIONS },
    warning: String,
    decidedBy: String,
    decidedAt: Date
});
reportCaseSchema.index({ status: 1, reportedAt: -1 });

module.exports = mongoose.model('ReportCase', reportCaseSchema);
