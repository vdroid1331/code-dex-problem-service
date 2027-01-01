const { projectPassedSchema, saveItemSchema, saveLinksSchema, saveResultsSchema, saveWorkspaceSchema } = require('codedex-shared/contracts');
const { parseBody } = require('codedex-shared/server');

const { createProjectService } = require('../config/projects');
const { answer } = require('../utils/answer');

const projects = createProjectService();

module.exports = {
    list: answer(async req => {
        const { projects: data, pagination } = await projects.list(req.user, req.query);
        return { data, pagination };
    }),
    get: answer(async req => ({ data: await projects.get(req.user, req.params.slug) })),
    saveItem: answer(req => projects.saveItem(req.user, req.params.slug, req.params.id, parseBody(saveItemSchema, req.body))),
    saveLinks: answer(req => projects.saveLinks(req.user, req.params.slug, parseBody(saveLinksSchema, req.body))),
    saveResults: answer(req => projects.saveResults(req.user, req.params.slug, req.params.id, parseBody(saveResultsSchema, req.body))),
    getWorkspace: answer(async req => ({ data: await projects.getWorkspace(req.user, req.params.slug) })),
    saveWorkspace: answer(async req => ({ data: await projects.saveWorkspace(req.user, req.params.slug, parseBody(saveWorkspaceSchema, req.body)) })),
    deleteWorkspace: answer(req => projects.deleteWorkspace(req.user, req.params.slug)),

    // For other services
    getRunInfo: answer(async req => ({ data: projects.getRunInfo(req.params.slug, req.query.milestone) })),
    getRun: answer(async req => ({ data: await projects.getRun(req.params.slug, req.query) })),
    savePassed: answer(req => projects.savePassed(req.params.slug, req.params.id, parseBody(projectPassedSchema, req.body)))
};
