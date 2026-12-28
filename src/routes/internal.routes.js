const express = require('express');

const { problemController } = require('../controllers');
const requireInternalKey = require('../utils/requireInternalKey');

const internalRouter = express.Router();

internalRouter.use(requireInternalKey);

internalRouter.get('/problems/:id', problemController.getProblemForJudge);

module.exports = internalRouter;
