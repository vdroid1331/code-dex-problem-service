const mongoose = require('mongoose');

/** How far a user is with a project, and where it can be seen. */
const projectProgressSchema = new mongoose.Schema({
    userId: { type: String, required: true },
    // Its slug
    project: { type: String, required: true },
    // The ids of items in its checklists
    checked: [String],
    repoUrl: { type: String, default: '' },
    demoUrl: { type: String, default: '' }
});
projectProgressSchema.index({ userId: 1, project: 1 }, { unique: true });

module.exports = mongoose.model('ProjectProgress', projectProgressSchema);
