const mongoose = require('mongoose');

/** Which problem was the daily one. Its date, such as 2026-12-29 in India, is the id, so there can only be one. */
const dailyProblemSchema = new mongoose.Schema({
    _id: String,
    problemId: { type: mongoose.Schema.Types.ObjectId, required: true }
});
dailyProblemSchema.index({ problemId: 1, _id: -1 });

module.exports = mongoose.model('DailyProblem', dailyProblemSchema);
