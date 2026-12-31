const {
    changeStatusSchema, createProblemSchema, generateCodeSchema, generateOutputsSchema, generateTestsSchema, importQuestionsSchema, moveTestSchema,
    restoreVersionSchema, saveProblemSchema, saveTestSchema, validationResultSchema
} = require('codedex-shared/contracts');
const { BadRequestError, createAuditor, createSettingsReader, parseBody } = require('codedex-shared/server');

const { redis } = require('../config/auth');
const logger = require('../config/logger');
const { AUTH_SERVICE_URL, INTERNAL_API_KEY } = require('../config/server.config');
const addValidationJobs = require('../queues/validationQueue');
const { generateCode } = require('../drivers');
const { ProblemRepository, ProblemVersionRepository } = require('../repositories');
const { AdminProblemService } = require('../services');
const { answer, userOf } = require('../utils/answer');
const readTestZip = require('../utils/testZip');

const service = new AdminProblemService({
    problemRepository: new ProblemRepository(),
    versionRepository: new ProblemVersionRepository(),
    audit: createAuditor({ url: AUTH_SERVICE_URL, key: INTERNAL_API_KEY, logger }),
    addValidationJobs,
    readSettings: createSettingsReader(redis)
});

function toNumber(name, text) {
    if(!/^\d{1,9}$/.test(text)) throw new BadRequestError(`${name} has to be a number`);
    return Number(text);
}
const indexOf = req => toNumber('The test', req.params.index);
const baseVersionOf = req => ({ baseVersion: toNumber('baseVersion', String(req.query.baseVersion)) });

module.exports = {
    list: answer(async req => {
        const { problems, pagination } = await service.list(userOf(req), req.query);
        return { data: problems, pagination };
    }),
    create: answer(async req => ({ data: await service.create(userOf(req), parseBody(createProblemSchema, req.body)) }), 201),
    importQuestions: answer(async req => ({ data: await service.importQuestions(userOf(req), parseBody(importQuestionsSchema, req.body)) }), 201),
    /** Only answers, and saves nothing. */
    generateCode: answer(req => ({ data: generateCode(parseBody(generateCodeSchema, req.body).signature) })),
    get: answer(async req => ({ data: await service.get(userOf(req), req.params.id) })),
    save: answer(async req => ({ data: await service.save(userOf(req), req.params.id, parseBody(saveProblemSchema, req.body)) })),
    changeStatus: answer(async req => ({ data: await service.changeStatus(userOf(req), req.params.id, parseBody(changeStatusSchema, req.body)) })),

    listTests: answer(async req => {
        const { tests, pagination } = await service.listTests(userOf(req), req.params.id, req.query);
        return { data: tests, pagination };
    }),
    getTest: answer(async req => ({ data: await service.getTest(userOf(req), req.params.id, indexOf(req)) })),
    addTest: answer(async req => ({ data: await service.addTest(userOf(req), req.params.id, parseBody(saveTestSchema, req.body)) }), 201),
    changeTest: answer(async req => ({ data: await service.changeTest(userOf(req), req.params.id, indexOf(req), parseBody(saveTestSchema, req.body)) })),
    moveTest: answer(async req => ({ data: await service.moveTest(userOf(req), req.params.id, indexOf(req), parseBody(moveTestSchema, req.body)) })),
    deleteTest: answer(async req => ({ data: await service.deleteTest(userOf(req), req.params.id, indexOf(req), baseVersionOf(req)) })),
    importTests: answer(async req => {
        if(!Buffer.isBuffer(req.body)) throw new BadRequestError('Send a ZIP file as application/zip');
        const options = { ...baseVersionOf(req), tests: readTestZip(req.body), replace: req.query.mode === 'replace' };
        return { data: await service.importTests(userOf(req), req.params.id, options) };
    }),

    listVersions: answer(async req => {
        const { versions, pagination } = await service.listVersions(userOf(req), req.params.id, req.query);
        return { data: versions, pagination };
    }),
    getVersion: answer(async req => ({ data: await service.getVersion(userOf(req), req.params.id, toNumber('The version', req.params.version)) })),
    restore: answer(async req => ({ data: await service.restore(userOf(req), req.params.id, parseBody(restoreVersionSchema, req.body)) })),

    check: answer(async req => ({ data: await service.check(userOf(req), req.params.id, parseBody(changeStatusSchema.pick({ baseVersion: true }), req.body)) }), 202),
    generateOutputs: answer(async req => ({ data: await service.generateOutputs(userOf(req), req.params.id, parseBody(generateOutputsSchema, req.body)) }), 202),
    generateTests: answer(async req => ({ data: await service.generateTests(userOf(req), req.params.id, parseBody(generateTestsSchema, req.body)) }), 202),

    getSource: answer(async req => ({ data: await service.getSource(req.params.id) })),
    getValidationData: answer(async req => ({
        data: await service.getValidationData(req.params.id, toNumber('The version', req.params.version), String(req.query.language))
    })),
    saveValidationResult: answer(async req => {
        await service.saveValidationResult(req.params.id, toNumber('The version', req.params.version), parseBody(validationResultSchema, req.body));
        return {};
    })
};
