const {
    createListSchema, saveBookmarkSchema, saveChecklistSchema, saveListSchema, saveNoteSchema, setListCuratedSchema, setListHiddenSchema
} = require('codedex-shared/contracts');
const { createAuditor, parseBody } = require('codedex-shared/server');

const { fetchProgress } = require('../apis/submissionApi');
const logger = require('../config/logger');
const { AUTH_SERVICE_URL, INTERNAL_API_KEY } = require('../config/server.config');
const { DailyProblemRepository, MyProblemRepository, ProblemListRepository, ProblemRepository } = require('../repositories');
const { DailyProblemService, MyProblemService, ProblemListService, ProblemService } = require('../services');
const { answer, userOf } = require('../utils/answer');

const problemRepository = new ProblemRepository();
const problemService = new ProblemService(problemRepository, fetchProgress);
const daily = new DailyProblemService({ dailyRepository: new DailyProblemRepository(), problemRepository, problemService });
const mine = new MyProblemService({ myProblemRepository: new MyProblemRepository(), problemService });
/** The controller for questions uses it, too. */
const lists = new ProblemListService({
    listRepository: new ProblemListRepository(),
    problemService,
    audit: createAuditor({ url: AUTH_SERVICE_URL, key: INTERNAL_API_KEY, logger })
});

module.exports = {
    lists,
    getDaily: answer(async req => ({ data: await daily.getToday(req.user) })),
    getDailyOf: answer(async req => ({ data: { problemId: await daily.getIdOf(req.params.date) } })),

    listNotes: answer(async req => {
        const { notes, pagination } = await mine.listNotes(req.user, req.query);
        return { data: notes, pagination };
    }),
    getMine: answer(async req => ({ data: await mine.get(req.user, req.params.id) })),
    saveNote: answer(req => mine.saveNote(req.user, req.params.id, parseBody(saveNoteSchema, req.body))),
    saveChecklist: answer(req => mine.saveChecklist(req.user, req.params.id, parseBody(saveChecklistSchema, req.body))),
    saveBookmark: answer(req => mine.saveBookmark(req.user, req.params.id, parseBody(saveBookmarkSchema, req.body))),

    listLists: answer(async req => {
        const { lists: data, pagination } = await lists.list(req.user, req.query);
        return { data, pagination };
    }),
    getList: answer(async req => {
        const { list, pagination } = await lists.get(req.user, req.params.id, req.query);
        return { data: list, pagination };
    }),
    createList: answer(async req => ({ data: await lists.create(req.user, parseBody(createListSchema, req.body)) }), 201),
    saveList: answer(async req => ({ data: await lists.save(userOf(req), req.params.id, parseBody(saveListSchema, req.body)) })),
    deleteList: answer(req => lists.delete(userOf(req), req.params.id)),
    addToList: answer(async req => ({ data: await lists.addProblem(userOf(req), req.params.id, req.params.problemId) })),
    removeFromList: answer(async req => ({ data: await lists.removeProblem(userOf(req), req.params.id, req.params.problemId) })),
    setCurated: answer(async req => ({ data: await lists.setCurated(userOf(req), req.params.id, parseBody(setListCuratedSchema, req.body)) })),
    setHidden: answer(async req => ({ data: await lists.setHidden(userOf(req), req.params.id, parseBody(setListHiddenSchema, req.body)) }))
};
