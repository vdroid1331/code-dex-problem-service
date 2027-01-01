const { saveItemSchema, saveLinksSchema } = require('codedex-shared/contracts');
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
    saveLinks: answer(req => projects.saveLinks(req.user, req.params.slug, parseBody(saveLinksSchema, req.body)))
};
