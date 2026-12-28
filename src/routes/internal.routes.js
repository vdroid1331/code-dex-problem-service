const express = require('express');

const { requireInternalKey } = require('codedex-shared/server');

const { INTERNAL_API_KEY } = require('../config/server.config');
const { problemController } = require('../controllers');

const internalRouter = express.Router();

internalRouter.use(requireInternalKey(INTERNAL_API_KEY));

internalRouter.get('/problems/:id', problemController.getProblemForSubmission);
internalRouter.get('/problems/:id/judging', problemController.getJudgingData);

module.exports = internalRouter;
