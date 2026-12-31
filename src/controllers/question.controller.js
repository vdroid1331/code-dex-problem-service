const { checkAnswersSchema, pickQuestionsSchema, showQuestionsSchema } = require('codedex-shared/contracts');
const { parseBody } = require('codedex-shared/server');

const { ProblemRepository } = require('../repositories');
const { QuestionService } = require('../services');
const { answer } = require('../utils/answer');
const { lists } = require('./practice.controller');

const service = new QuestionService({ problemRepository: new ProblemRepository(), listService: lists });

module.exports = {
    show: answer(async req => ({ data: await service.show(parseBody(showQuestionsSchema, req.body)) })),
    check: answer(async req => ({ data: await service.check(parseBody(checkAnswersSchema, req.body)) })),
    pick: answer(async req => ({ data: await service.pick(parseBody(pickQuestionsSchema, req.body)) }))
};
