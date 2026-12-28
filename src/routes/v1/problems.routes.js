const express = require('express');

const { allow, allowGuests } = require('../../config/auth');
const { problemController } = require('../../controllers');

const problemRouter = express.Router();

// If any request comes and route continues with /ping, we map it to pingProblemController
problemRouter.get('/ping', problemController.pingProblemController);

// Before /:id, or it would be taken for an id
problemRouter.get('/tags', problemController.getTags);

problemRouter.get('/solved-counts/:userId', problemController.getSolvedCounts);

problemRouter.get('/:id', problemController.getProblem);

problemRouter.get('/', allowGuests, problemController.getProblems);

problemRouter.post('/', allow('problem:create'), problemController.addProblem);

problemRouter.delete('/:id', allow('problem:archive'), problemController.deleteProblem);

// Which problems they may change is checked in the service
problemRouter.put('/:id', allow(), problemController.updateProblem);


module.exports = problemRouter;