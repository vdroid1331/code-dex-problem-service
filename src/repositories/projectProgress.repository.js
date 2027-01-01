const { ProjectProgress } = require('../models');

class ProjectProgressRepository {

    /** By the slug of the project. */
    async get(userId, slugs) {
        const all = await ProjectProgress.find({ userId, project: { $in: slugs } }).lean();
        return new Map(all.map(({ project, checked, repoUrl, demoUrl }) => [project, { checked: new Set(checked), links: { repoUrl, demoUrl } }]));
    }

    async setChecked(userId, project, item, isChecked) {
        await this.#update({ userId, project }, isChecked ? { $addToSet: { checked: item } } : { $pull: { checked: item } });
    }

    async addChecked(userId, project, items) {
        await this.#update({ userId, project }, { $addToSet: { checked: { $each: items } } });
    }

    async setLinks(userId, project, { repoUrl, demoUrl }) {
        await this.#update({ userId, project }, { $set: { repoUrl, demoUrl } });
    }

    async #update(filter, change) {
        const update = () => ProjectProgress.updateOne(filter, change, { upsert: true });
        try {
            await update();
        } catch(error) {
            if(error.code !== 11000) throw error;
            await update(); // two at once: the other one made it
        }
    }
}

module.exports = ProjectProgressRepository;
