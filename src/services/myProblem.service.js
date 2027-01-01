const { BadRequestError, ConflictError } = require('codedex-shared/server');

const parsePagination = require('../utils/pagination');

const MAX_BOOKMARKS = 1000;
const PREVIEW_LENGTH = 200;

/** Notes and bookmarks. Only for the user themself. */
class MyProblemService {

    constructor({ myProblemRepository, problemService }) {
        this.myProblemRepository = myProblemRepository;
        this.problemService = problemService;
    }

    async get(user, idOrSlug) {
        const problem = await this.problemService.getProblem(idOrSlug);
        const mine = await this.myProblemRepository.get(user.id, problem._id);
        return { isBookmarked: Boolean(mine?.bookmarkedAt), note: mine?.note ?? '', ticked: mine?.ticked ?? [] };
    }

    async saveNote(user, idOrSlug, { note }) {
        const problem = await this.problemService.getProblem(idOrSlug);
        await this.myProblemRepository.saveNote(user.id, problem._id, note.trim() ? note : '');
    }

    async saveChecklist(user, idOrSlug, { ticked }) {
        const problem = await this.problemService.getProblem(idOrSlug);
        const points = problem.checklist?.length ?? 0;
        if(ticked.some(index => index >= points)) throw new BadRequestError('The checklist has changed. Reload the page.');
        await this.myProblemRepository.saveTicked(user.id, problem._id, [...new Set(ticked)]);
    }

    async saveBookmark(user, idOrSlug, { isBookmarked }) {
        const problem = await this.problemService.getProblem(idOrSlug);
        // All of them are part of a query
        if(isBookmarked && await this.myProblemRepository.countBookmarks(user.id) >= MAX_BOOKMARKS) {
            throw new ConflictError(`You can have at most ${MAX_BOOKMARKS} bookmarks.`);
        }
        await this.myProblemRepository.saveBookmark(user.id, problem._id, isBookmarked);
    }

    /** The last changed one first. */
    async listNotes(user, query) {
        const { page, limit } = parsePagination(query);
        const { notes, total } = await this.myProblemRepository.listNotes(user.id, { skip: (page - 1) * limit, limit });
        const problems = await this.problemService.getSummaries(notes.map(({ problemId }) => problemId));
        return {
            notes: notes.map(({ problemId, note, noteUpdatedAt }) => ({
                // Always there: problems that were published are never deleted
                problem: problems.get(String(problemId)) ?? { _id: problemId, title: 'Problem', difficulty: 'easy' },
                preview: note.slice(0, PREVIEW_LENGTH),
                updatedAt: noteUpdatedAt.toISOString()
            })),
            pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
        };
    }
}

module.exports = MyProblemService;
