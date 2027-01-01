const mongoose = require('mongoose');

const files = [new mongoose.Schema({ path: { type: String, required: true }, text: { type: String, default: '' } }, { _id: false })];

/** What a user builds in the browser. One for each project. */
const workspaceSchema = new mongoose.Schema({
    userId: { type: String, required: true },
    // The slug of the project
    project: { type: String, required: true },
    files,
    // Goes up with each change, so that a second tab can't replace newer files without knowing
    version: { type: Number, required: true }
}, { timestamps: { createdAt: false, updatedAt: true } });
workspaceSchema.index({ userId: 1, project: 1 }, { unique: true });

/** A copy for others, as it was when its post was saved. It has the id of the post. */
const shownWorkspaceSchema = new mongoose.Schema({ files });

module.exports = {
    ShownWorkspace: mongoose.model('ShownWorkspace', shownWorkspaceSchema),
    Workspace: mongoose.model('Workspace', workspaceSchema)
};
