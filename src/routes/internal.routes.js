const express = require('express');

const { requireServiceToken } = require('codedex-shared/server');

const { INTERNAL_API_KEY } = require('../config/server.config');
const { adminProblemController, problemController } = require('../controllers');
const practiceController = require('../controllers/practice.controller');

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

// Who solved it gets coins
internalRouter.get('/daily/:date', practiceController.getDailyOf);

// The AI service asks for the first, and sends the second
internalRouter.get('/embeddings/missing', problemController.getMissingEmbeddings);
internalRouter.post('/embeddings', express.json({ limit: '4mb' }), problemController.saveEmbeddings);

// How the evaluator runs reference solutions. It can send back 10 MB of outputs, which are longer as JSON
internalRouter.get('/problems/:id/versions/:version/validation', adminProblemController.getValidationData);
internalRouter.post('/problems/:id/versions/:version/validation', express.json({ limit: '64mb' }), adminProblemController.saveValidationResult);

module.exports = internalRouter;
