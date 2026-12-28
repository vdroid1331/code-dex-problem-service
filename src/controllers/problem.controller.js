const { NotImplementedError } = require('codedex-shared/server');

const { fetchProgress } = require('../apis/submissionApi');
const { ProblemService } = require('../services');
const { ProblemRepository } = require('../repositories');
const { StatusCodes } = require('http-status-codes');

const problemService = new ProblemService(new ProblemRepository(), fetchProgress);

function pingProblemController(req, res) {
    return res.json({message: 'Problem controller is up'});
}

async function addProblem(req, res, next) {
    try {
        const newproblem = await problemService.createProblem(req.body, req.user.id);
        return res.status(StatusCodes.CREATED).json({
            success: true,
            message: 'Successfully created a new problem',
            error: {},
            data: newproblem
        })
    } catch(error) {
        next(error);
    }
}

async function getProblem(req, res, next) {
    try {
        const problem = await problemService.getProblem(req.params.id);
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

async function deleteProblem(req, res, next) {
    try {
        const deletedProblem = await problemService.deleteProblem(req.params.id);
        return res.status(StatusCodes.OK).json({
            success: true,
            message: 'Successfully deleted the problem',
            error: {},
            data: deletedProblem
        });
    } catch(error) {
        next(error);
    }
}

async function updateProblem(req, res, next) {
    try {
        await problemService.checkCanUpdate(req.user, req.params.id);
        // nothing implemented
        throw new NotImplementedError('Updating a problem');
    } catch(error) {
        next(error);
    }
}

module.exports = {
    addProblem,
    getProblem,
    getProblemForSubmission,
    getJudgingData,
    getProblems,
    getTags,
    getSolvedCounts,
    deleteProblem,
    updateProblem,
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