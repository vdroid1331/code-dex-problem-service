const { saveKnownSchema, saveReadSchema } = require('codedex-shared/contracts');
const { parseBody } = require('codedex-shared/server');

const { fetchProgress } = require('../apis/submissionApi');
const { LearnProgressRepository, ProblemListRepository, ProblemRepository } = require('../repositories');
const { LearnService, ProblemService } = require('../services');
const { answer } = require('../utils/answer');
const { readLearnFiles } = require('../utils/learnFiles');

const problemRepository = new ProblemRepository();
const learn = new LearnService({
    ...readLearnFiles(),
    problemRepository,
    listRepository: new ProblemListRepository(),
    progressRepository: new LearnProgressRepository(),
    problemService: new ProblemService(problemRepository, fetchProgress)
});

module.exports = {
    listArticles: answer(async req => {
        const { articles: data, pagination } = await learn.listArticles(req.user, req.query);
        return { data, pagination };
    }),
    getArticle: answer(async req => ({ data: await learn.getArticle(req.user, req.params.slug) })),
    saveRead: answer(req => learn.saveRead(req.user, req.params.slug, parseBody(saveReadSchema, req.body))),
    listRoadmaps: answer(async req => {
        const { roadmaps: data, pagination } = await learn.listRoadmaps(req.user, req.query);
        return { data, pagination };
    }),
    getRoadmap: answer(async req => ({ data: await learn.getRoadmap(req.user, req.params.slug) })),
    saveKnown: answer(req => learn.saveKnown(req.user, req.params.slug, req.params.id, parseBody(saveKnownSchema, req.body)))
};
