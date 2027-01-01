const { files } = require('../config/projects');
const { ProblemListRepository } = require('../repositories');
const { LoopService } = require('../services');
const { answer } = require('../utils/answer');

const service = new LoopService({ loops: files.loops, listRepository: new ProblemListRepository() });

module.exports = {
    list: answer(async req => {
        const { loops: data, pagination } = service.list(req.query);
        return { data, pagination };
    }),
    listCompanies: answer(async () => ({ data: service.listCompanies() })),
    get: answer(async req => ({ data: await service.get(req.params.slug) })),
    getRounds: answer(async req => ({ data: service.getRounds(req.params.slug) }))
};
