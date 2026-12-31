const { pickProblemsSchema, publishReservedSchema, saveEmbeddingsSchema } = require('codedex-shared/contracts');
const { parseBody } = require('codedex-shared/server');

const { fetchProgress } = require('../apis/submissionApi');
const { ProblemService, SimilarProblemService } = require('../services');
const { EmbeddingRepository, MyProblemRepository, ProblemRepository } = require('../repositories');
const { StatusCodes } = require('http-status-codes');
const { answer } = require('../utils/answer');

const problemService = new ProblemService(new ProblemRepository(), fetchProgress, userId => new MyProblemRepository().getBookmarks(userId));
const similarProblemService = new SimilarProblemService({ embeddingRepository: new EmbeddingRepository(), problemService });

function pingProblemController(req, res) {
    return res.json({message: 'Problem controller is up'});
}

async function getProblem(req, res, next) {
    try {
        const problem = await problemService.getProblem(req.params.id, req.user);
        return res.status(StatusCodes.OK).json({
            success: true,
            error: {},
            message: 'Successfully fetched a problem',
            data: problem
        })
    } catch(error) {
        next(error);
    }
}

async function getProblemForSubmission(req, res, next) {
    try {
        const problem = await problemService.getProblemForSubmission(req.params.id);
        return res.status(StatusCodes.OK).json({
            success: true,
            error: {},
            message: 'Successfully fetched a problem',
            data: problem
        })
    } catch(error) {
        next(error);
    }
}

async function getJudgingData(req, res, next) {
    try {
        const problem = await problemService.getJudgingData(req.params.id);
        return res.status(StatusCodes.OK).json({
            success: true,
            error: {},
            message: 'Successfully fetched the tests',
            data: problem
        })
    } catch(error) {
        next(error);
    }
}

async function getProblems(req, res, next) {
    try {
        const { problems, pagination } = await problemService.getProblems(req.query, req.user);
        return res.status(StatusCodes.OK).json({
            success: true,
            message: 'Successfully fetched the problems',
            error: {},
            data: problems,
            pagination
        });
    } catch(error) {
        next(error);
    }
}

async function getSolvedCounts(req, res, next) {
    try {
        const counts = await problemService.getSolvedCounts(req.params.userId);
        return res.status(StatusCodes.OK).json({
            success: true,
            message: 'Successfully counted the solved problems',
            error: {},
            data: counts
        });
    } catch(error) {
        next(error);
    }
}

async function getTags(req, res, next) {
    try {
        const tags = await problemService.getTags();
        return res.status(StatusCodes.OK).json({
            success: true,
            message: 'Successfully fetched the tags',
            error: {},
            data: tags
        });
    } catch(error) {
        next(error);
    }
}

const getTagCounts = answer(async req => ({ data: await problemService.getTagCounts(req.query) }));
const getCompanies = answer(async () => ({ data: await problemService.getCompanies() }));
const getCompaniesOf = answer(async req => ({ data: await problemService.getCompaniesOf(req.user, req.params.id) }));
const pick = answer(async req => ({ data: await problemService.pick(parseBody(pickProblemsSchema, req.body)) }));
const getContestProblem = answer(async req => ({ data: await problemService.getContestProblem(req.params.id) }));
const getNeighbors = answer(async req => ({ data: await problemService.getNeighbors(req.params.id, req.query, req.user) }));
const getRandom = answer(async req => ({ data: { problem: await problemService.getRandom(req.query, req.user) } }));
const getSimilar = answer(async req => ({ data: await similarProblemService.getSimilar(req.params.id, req.user) }));
const getMissingEmbeddings = answer(async req => ({ data: await similarProblemService.getMissing(String(req.query.model)) }));
const saveEmbeddings = answer(req => similarProblemService.save(parseBody(saveEmbeddingsSchema, req.body)));
const publishReserved = answer(req => {
    const { ids } = parseBody(publishReservedSchema, req.body);
    return problemService.publishReserved(ids);
});

module.exports = {
    getCompanies,
    getCompaniesOf,
    pick,
    getContestProblem,
    getNeighbors,
    getRandom,
    getSimilar,
    getMissingEmbeddings,
    saveEmbeddings,
    publishReserved,
    getProblem,
    getProblemForSubmission,
    getJudgingData,
    getProblems,
    getTagCounts,
    getTags,
    getSolvedCounts,
    pingProblemController
}

/**
 * 
 * res
 * 
 * res.status -> returns the same response object with status property set
 * .json -> return the same response object which has status set but this json to be returned is also set
 * 
 */