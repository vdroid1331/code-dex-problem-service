const express = require('express');

const { requireServiceToken } = require('codedex-shared/server');

const { INTERNAL_API_KEY } = require('../config/server.config');
const { problemController } = require('../controllers');

const internalRouter = express.Router();

internalRouter.use(requireServiceToken(INTERNAL_API_KEY, 'problem'));

internalRouter.get('/problems/:id', problemController.getProblemForSubmission);
internalRouter.get('/problems/:id/judging', problemController.getJudgingData);

module.exports = internalRouter;
