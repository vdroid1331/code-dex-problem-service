const { createHash, randomInt } = require("crypto");

const { DIFFICULTIES, METHOD_LANGUAGES, TABLE_LANGUAGES } = require("codedex-shared/contracts");
const { ForbiddenError, hasPermission, NotFoundError, UnauthorizedError } = require("codedex-shared/server");
const { Types } = require("mongoose");

const { useLocalImages } = require("../utils/localImages");
const parsePagination = require("../utils/pagination");
const parseFilter = require("../utils/problemFilter");
const { parseSort } = parseFilter;
const { GENERAL, isReadable, isUsable, LISTED, READABLE, takesCode } = require("../utils/problemState");
const { personalize } = require("../generators");
const { toShown } = require("../utils/question");

// Mongoose's isValidObjectId also accepts any 12 characters, such as "valid-number"
const OBJECT_ID = /^[0-9a-f]{24}$/i;

class ProblemService {

    constructor(problemRepository, fetchProgress, getBookmarks) {
        this.problemRepository = problemRepository;
        this.fetchProgress = fetchProgress;
        this.getBookmarks = getBookmarks;
    }

    /**
     * For users, not guests, each problem has their progress, and they can filter by it.
     * With ?near=, the id of a problem, the page is the one where it is, or where it would be if it doesn't match.
     */
    async getProblems(query, user) {
        const { page: wanted, limit } = parsePagination(query);
        const sort = parseSort(query);
        const { filter, progress } = await this.#toFilter(query, user);
        const page = query.near ? await this.#findPage(filter, String(query.near), sort, limit) : wanted;
        const { problems, total } = await this.problemRepository.getProblems(filter, { skip: (page - 1) * limit, limit, sort });
        if(progress) mark(problems, progress);
        return { problems, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
    }

    async #findPage(filter, problemId, sort, limit) {
        const problem = await this.#getSummary(problemId);
        const [before, total] = await Promise.all([this.problemRepository.countBefore(filter, problem, sort), this.problemRepository.count(filter)]);
        return Math.floor(Math.min(before, Math.max(total - 1, 0)) / limit) + 1;
    }

    /** The problems before and after this one in the list with these filters. Null where it ends. */
    async getNeighbors(problemId, query, user) {
        const sort = parseSort(query);
        const [problem, { filter }] = await Promise.all([this.#getSummary(problemId), this.#toFilter(query, user)]);
        const [previous, next] = await Promise.all([-1, 1].map(step => this.problemRepository.getNext(filter, problem, sort, step)));
        return { previous, next };
    }

    /** Any problem of the list with these filters, except ?exclude=. Undefined if there is none. */
    async getRandom(query, user) {
        const { filter } = await this.#toFilter(query, user);
        const others = OBJECT_ID.test(query.exclude) ? { $and: [filter, { _id: { $ne: String(query.exclude) } }] } : filter;
        const count = await this.problemRepository.count(others);
        if(count === 0) return undefined;
        const { problems } = await this.problemRepository.getProblems(others, { skip: randomInt(count), limit: 1 });
        return problems[0];
    }

    async #getSummary(problemId) {
        const problem = OBJECT_ID.test(problemId) && (await this.getSummaries([problemId])).get(problemId.toLowerCase());
        if(!problem) throw new NotFoundError('Problem', problemId);
        return problem;
    }

    async #toFilter(query, user) {
        const { progress: wanted, bookmarked, ...filter } = parseFilter(query);
        if(wanted && !user) throw new UnauthorizedError('Please log in to filter by your progress');
        if(bookmarked && !user) throw new UnauthorizedError('Please log in to see your bookmarks');
        if(filter.companies) checkPremium(user);

        const progress = user && await this.#getProgress(user.id, Boolean(wanted));
        if(wanted === 'todo') filter.$nor = [{ _id: { $in: [...progress.solved, ...progress.done, ...progress.attempted] } }];
        else if(wanted) filter.$and = [{ _id: { $in: [...progress[wanted]] } }];

        if(bookmarked) filter.$or = [{ _id: { $in: await this.getBookmarks(user.id) } }];

        // Asked for by id, archived ones are there too: they are in lists of submissions
        return { filter: { $and: [filter._id ? READABLE : LISTED, filter] }, progress };
    }

    /** Returns undefined if the submission service is down, unless the answer depends on it. */
    async #getProgress(userId, isNeeded) {
        try {
            const { solved, attempted, done = [] } = await this.fetchProgress(userId);
            return { solved: new Set(solved), attempted: new Set(attempted), done: new Set(done) };
        } catch(error) {
            if(isNeeded) throw error;
        }
    }

    /** The same for problems from elsewhere, such as a list. Without the submission service, they have no progress. */
    async addProgress(problems, user) {
        const progress = user && problems.length > 0 && await this.#getProgress(user.id, false);
        if(progress) mark(problems, progress);
        return problems;
    }

    /** Problems that users can read, by their id. */
    async getSummaries(ids, filter = READABLE) {
        const problems = await this.problemRepository.getSummaries(ids, filter);
        return new Map(problems.map(problem => [String(problem._id), problem]));
    }

    /** For each difficulty, how many problems with code there are and how many of them the user has solved. */
    async getSolvedCounts(userId) {
        const { solved } = await this.fetchProgress(userId);
        const [totals, own] = await Promise.all([
            this.problemRepository.countByDifficulty(),
            this.problemRepository.countByDifficulty(solved)
        ]);
        return Object.fromEntries(DIFFICULTIES.map(name => [name, { solved: own[name] ?? 0, total: totals[name] ?? 0 }]));
    }

    async getTags() {
        return this.problemRepository.getTags();
    }

    async getTagCounts(query) {
        return this.problemRepository.countValues('tags', parseFilter({ kind: query.kind }));
    }

    /** Everyone can see which companies there are. Which problems they ask is only for premium. */
    async getCompanies() {
        return this.problemRepository.countValues('companies');
    }

    async getCompaniesOf(user, problemId) {
        checkPremium(user);
        const problem = await this.problemRepository.getProblem(problemId);
        if(!isReadable(problem)) throw new NotFoundError('Problem', problemId);
        return problem.companies;
    }

    /** For an interview, the easiest first. There can be fewer than `count`. Only for other services. */
    async pick({ kind, count, difficulty, company, tags, solved, exclude }) {
        const toIds = ids => ids.filter(id => OBJECT_ID.test(id)).map(id => new Types.ObjectId(id)); // aggregate doesn't do that
        const topics = tags && { tags: { $in: tags } };
        const ofKind = {
            design: { 'question.type': 'design', ...topics },
            talk: { 'question.type': 'written', ...(topics ?? { tags: 'Behavioral' }) },
            page: { 'question.type': 'page', ...topics }
        }[kind] ?? {
            'testCases.0': { $exists: true }, 'codeStubs.language': { $in: kind === 'sql' ? TABLE_LANGUAGES : METHOD_LANGUAGES }, ...(topics ?? GENERAL)
        };
        const filter = {
            ...ofKind, ...(difficulty && { difficulty }), ...(company && { companies: company })
        };
        const [known, never] = [toIds(solved), toIds(exclude)];
        const picked = await this.problemRepository.pick({ ...filter, _id: { $nin: [...known, ...never] } }, count);
        if(picked.length < count) {
            picked.push(...await this.problemRepository.pick({ ...filter, _id: { $in: known, $nin: never } }, count - picked.length));
        }
        return picked
            .sort((a, b) => DIFFICULTIES.indexOf(a.difficulty) - DIFFICULTIES.indexOf(b.difficulty))
            .map(({ _id, title, slug, difficulty }) => ({ problemId: String(_id), title, slug, difficulty }));
    }

    /** Takes an id too: problems without a slug have nothing else, and older links use it. */
    async getProblem(idOrSlug, user) {
        const problem = OBJECT_ID.test(idOrSlug)
            ? await this.problemRepository.getProblem(idOrSlug)
            : await this.problemRepository.getProblemBySlug(idOrSlug);
        if(!isReadable(problem)) throw new NotFoundError('Problem', idOrSlug); // as if it didn't exist
        return toPublic(problem, user?.id);
    }

    /** What the submission service needs to queue code. Only for other services, never for users. */
    async getProblemForSubmission(problemId) {
        const problem = await this.problemRepository.getProblem(problemId);
        if(!isUsable(problem)) throw new NotFoundError('Problem', problemId);
        const { version, testCases, checker, limits } = toJudgingData(problem);
        return {
            kind: problem.kind ?? 'code',
            isArchived: problem.status === 'archived',
            isReserved: problem.status === 'reserved',
            codeStubs: problem.toObject().codeStubs,
            sampleTests: testCases.filter(testCase => testCase.isSample),
            testCount: testCases.length,
            version,
            checker,
            limits
        };
    }

    /** For a contest: what users see, and what only its organizers may know. */
    async getContestProblem(problemId) {
        const problem = await this.problemRepository.getProblem(problemId);
        if(!isUsable(problem) || !takesCode(problem)) throw new NotFoundError('Problem', problemId); // contests are about code
        const { title, slug, difficulty, authorId, status } = problem;
        const shown = toPublic(problem);
        // These would help too much
        delete shown.number;
        delete shown.editorial;
        delete shown.checklist;
        delete shown.tags;
        delete shown.hasCompanies;
        return { info: { title, slug, difficulty, authorId, isReserved: status === 'reserved' }, problem: shown };
    }

    /** After a contest. */
    async publishReserved(ids) {
        await this.problemRepository.publishReserved(ids);
    }

    /** Includes the hidden test cases. Only for the evaluator, which keeps them until the version changes. */
    async getJudgingData(problemId) {
        return toJudgingData(await this.problemRepository.getProblem(problemId));
    }
}

function checkPremium(user) {
    if(!user) throw new UnauthorizedError('Please log in');
    if(!hasPermission(user, 'premium:use')) throw new ForbiddenError('Companies are part of premium');
}

function mark(problems, { solved, attempted, done }) {
    for(const problem of problems) {
        const id = String(problem._id);
        problem.progress = solved.has(id) ? 'solved' : done.has(id) ? 'done' : attempted.has(id) ? 'attempted' : 'todo';
    }
}

function toJudgingData(problem) {
    const { testCases, checker = { type: 'exact' }, limits = {} } = problem.toObject();
    const data = { testCases: testCases.map(({ input, output, isSample }) => ({ input, output, isSample })), checker, limits };
    // Made from the data itself, so it can't be forgotten when a problem is changed
    return { version: createHash('sha256').update(JSON.stringify(data)).digest('hex'), ...data };
}

/** Everything users may see. Hidden tests, solutions, the checker and the key of a question would give the answer away. */
function toPublic(stored, userId) {
    const problem = personalize(stored.toObject(), userId);
    const { _id, number, title, slug, difficulty, tags, companies = [], description, editorial, checklist = [], codeStubs, testCases, status, kind } = problem;
    return {
        _id, number, title, slug, difficulty, tags, codeStubs,
        ...(takesCode(problem) ? { editorial, ...(checklist.length > 0 && { checklist }) } : { kind, question: toShown(problem, userId) }),
        description: useLocalImages(description),
        testCases: testCases.filter(testCase => testCase.isSample),
        ...(companies.length > 0 && { hasCompanies: true }),
        ...(status === 'archived' && { isArchived: true })
    };
}

module.exports = ProblemService;
