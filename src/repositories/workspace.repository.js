const { ShownWorkspace, Workspace } = require('../models');

// A list, because names of fields in MongoDB shouldn't have dots
const toList = files => Object.entries(files).map(([path, text]) => ({ path, text }));
const toFiles = list => Object.fromEntries(list.map(({ path, text }) => [path, text]));

class WorkspaceRepository {

    async get(userId, project) {
        const found = await Workspace.findOne({ userId, project }).lean();
        return found && { files: toFiles(found.files), version: found.version, savedAt: found.updatedAt };
    }

    /** Returns the new version, or null if `version` isn't the last one. */
    async save(userId, project, files, version) {
        const list = toList(files);
        if(version === 0) {
            try {
                await Workspace.create({ userId, project, files: list, version: 1 });
                return 1;
            } catch(error) {
                if(error.code !== 11000) throw error;
                return null; // another tab was first
            }
        }
        const saved = await Workspace.findOneAndUpdate({ userId, project, version }, { $set: { files: list }, $inc: { version: 1 } }, { returnDocument: 'after', projection: { version: 1 } }).lean();
        return saved && saved.version;
    }

    async delete(userId, project) {
        await Workspace.deleteOne({ userId, project });
    }

    async show(postId, files) {
        await ShownWorkspace.updateOne({ _id: postId }, { $set: { files: toList(files) } }, { upsert: true });
    }

    async getShown(postId) {
        const found = await ShownWorkspace.findById(postId).lean();
        return found && toFiles(found.files);
    }

    async deleteShown(postId) {
        await ShownWorkspace.deleteOne({ _id: postId });
    }
}

module.exports = WorkspaceRepository;
