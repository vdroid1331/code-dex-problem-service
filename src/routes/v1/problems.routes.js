const express = require('express');

const { allow, allowGuests } = require('../../config/auth');
const { problemController } = require('../../controllers');

const problemRouter = express.Router();

// If any request comes and route continues with /ping, we map it to pingProblemController
problemRouter.get('/ping', problemController.pingProblemController);

// Before /:id, or it would be taken for an id
problemRouter.get('/tags', problemController.getTags);

problemRouter.get('/tags/counts', problemController.getTagCounts);

problemRouter.get('/companies', problemController.getCompanies);

problemRouter.get('/solved-counts/:userId', problemController.getSolvedCounts);

problemRouter.get('/random', allowGuests, problemController.getRandom);

problemRouter.get('/:id/neighbors', allowGuests, problemController.getNeighbors);

problemRouter.get('/:id/companies', allow('premium:use'), problemController.getCompaniesOf);

problemRouter.get('/:id/similar', allowGuests, problemController.getSimilar);

// Questions have their options in another order for each user
problemRouter.get('/:id', allowGuests, problemController.getProblem);

problemRouter.get('/', allowGuests, problemController.getProblems);

module.exports = problemRouter;