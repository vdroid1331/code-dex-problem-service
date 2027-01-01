const express = require('express');

const discussionRouter = require('./discussions.routes');
const learnRouter = require('./learn.routes');
const loopRouter = require('./loop.routes');
const practiceRouter = require('./practice.routes');
const problemRouter = require('./problems.routes');
const projectRouter = require('./project.routes');

const v1Router = express.Router();

// If any request comes and route continues with /problems, we map it to problemRouter
v1Router.use('/problems', problemRouter);

v1Router.use(practiceRouter);
v1Router.use(discussionRouter);
v1Router.use(learnRouter);
v1Router.use('/loops', loopRouter);
v1Router.use(projectRouter);

module.exports = v1Router;