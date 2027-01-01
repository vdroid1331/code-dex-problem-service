const express = require('express');

const { requireServiceToken } = require('codedex-shared/server');

const { INTERNAL_API_KEY } = require('../config/server.config');
const { adminProblemController, problemController } = require('../controllers');
const loopController = require('../controllers/loop.controller');
const practiceController = require('../controllers/practice.controller');
const projectController = require('../controllers/project.controller');
const questionController = require('../controllers/question.controller');

const internalRouter = express.Router();

internalRouter.use(requireServiceToken(INTERNAL_API_KEY, 'problem'));

internalRouter.get('/problems/:id', problemController.getProblemForSubmission);
internalRouter.get('/problems/:id/public', problemController.getProblem);
internalRouter.get('/problems/:id/contest', problemController.getContestProblem);
internalRouter.post('/problems/publish-reserved', express.json(), problemController.publishReserved);
internalRouter.post('/problems/pick', express.json({ limit: '1mb' }), problemController.pick);
internalRouter.get('/problems/:id/judging', problemController.getJudgingData);
// For the AI service, which checks who may see it
internalRouter.get('/problems/:id/source', adminProblemController.getSource);

// Questions without code. The submission service has the answers, and this one the keys
internalRouter.post('/questions/show', express.json(), questionController.show);
internalRouter.post('/questions/check', express.json({ limit: '2mb' }), questionController.check);
internalRouter.post('/questions/pick', express.json({ limit: '1mb' }), questionController.pick);

// Projects in the sandbox: the submission service asks for the first, and the evaluator for the others
internalRouter.get('/projects/:slug/run-info', projectController.getRunInfo);
internalRouter.get('/projects/:slug/run', projectController.getRun);
internalRouter.post('/projects/:slug/milestones/:id/passed', express.json(), projectController.savePassed);

// What the rounds of an interview loop ask
internalRouter.get('/loops/:slug', loopController.getRounds);

// Who solved it gets coins
internalRouter.get('/daily/:date', practiceController.getDailyOf);

// The AI service asks for the first, and sends the second
internalRouter.get('/embeddings/missing', problemController.getMissingEmbeddings);
internalRouter.post('/embeddings', express.json({ limit: '4mb' }), problemController.saveEmbeddings);

// How the evaluator runs reference solutions. It can send back 10 MB of outputs, which are longer as JSON
internalRouter.get('/problems/:id/versions/:version/validation', adminProblemController.getValidationData);
internalRouter.post('/problems/:id/versions/:version/validation', express.json({ limit: '64mb' }), adminProblemController.saveValidationResult);

module.exports = internalRouter;
