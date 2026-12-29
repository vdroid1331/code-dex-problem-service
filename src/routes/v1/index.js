const express = require('express');

const practiceRouter = require('./practice.routes');
const problemRouter = require('./problems.routes');

const v1Router = express.Router();

// If any request comes and route continues with /problems, we map it to problemRouter
v1Router.use('/problems', problemRouter);

v1Router.use(practiceRouter);

module.exports = v1Router;