const { createHash } = require("crypto");

const { BadRequestError, ForbiddenError, hasPermission } = require("codedex-shared/server");

const sanitizeMarkdownContent = require("../utils/markdownSanitizer");
const { useLocalImages } = require("../utils/localImages");
const parsePagination = require("../utils/pagination");
const parseFilter = require("../utils/problemFilter");
const slugify = require("../utils/slugify");

// Mongoose's isValidObjectId also accepts any 12 characters, such as "valid-number"
const OBJECT_ID = /^[0-9a-f]{24}$/i;

class ProblemService {

    constructor(problemRepository) {
        this.problemRepository = problemRepository;
    }

    async createProblem(body, authorId) {
        if(typeof body?.description !== "string") throw new BadRequestError("Description cannot be empty");
        const problemData = { ...body, authorId };
        // 1. Sanitize the markdown for description
        problemData.description = sanitizeMarkdownContent(problemData.description);

        if(problemData.slug === undefined && typeof problemData.title === "string") {
            problemData.slug = slugify(problemData.title);
        }

        const problem = await this.problemRepository.createProblem(problemData);

        return problem;
    }

    async getProblems(query) {
        const { page, limit } = parsePagination(query);
        const { problems, total } = await this.problemRepository.getProblems(parseFilter(query), { skip: (page - 1) * limit, limit });
        return { problems, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
    }

    async getTags() {
        return this.problemRepository.getTags();
    }

    /** Takes an id too: problems without a slug have nothing else, and older links use it. */
    async getProblem(idOrSlug) {
        const problem = OBJECT_ID.test(idOrSlug)
            ? await this.problemRepository.getProblem(idOrSlug)
            : await this.problemRepository.getProblemBySlug(idOrSlug);
        const visible = withoutHiddenTests(problem);
        return { ...visible, description: useLocalImages(visible.description) };
    }

    /** What the submission service needs to queue code. Only for other services, never for users. */
    async getProblemForSubmission(problemId) {
        const problem = await this.problemRepository.getProblem(problemId);
        const { version, testCases, checker, limits } = toJudgingData(problem);
        return {
            codeStubs: problem.toObject().codeStubs,
            sampleTests: testCases.filter(testCase => testCase.isSample),
            testCount: testCases.length,
            version,
            checker,
            limits
        };
    }

    /** Includes the hidden test cases. Only for the evaluator, which keeps them until the version changes. */
    async getJudgingData(problemId) {
        return toJudgingData(await this.problemRepository.getProblem(problemId));
    }

    /** Setters may change the problems they made, admins all of them. */
    async checkCanUpdate(user, problemId) {
        if(hasPermission(user, 'problem:update:any')) return;
        if(!hasPermission(user, 'problem:update:own')) throw new ForbiddenError();
        const { authorId } = await this.problemRepository.getProblem(problemId);
        if(!authorId || authorId !== user.id) throw new ForbiddenError('You can only change your own problems');
    }

    async deleteProblem(problemId) {
        const problem = await this.problemRepository.deleteProblem(problemId);
        return withoutHiddenTests(problem);
    }

}

function toJudgingData(problem) {
    const { testCases, checker = { type: 'exact' }, limits = {} } = problem.toObject();
    const data = { testCases: testCases.map(({ input, output, isSample }) => ({ input, output, isSample })), checker, limits };
    // Made from the data itself, so it can't be forgotten when a problem is changed
    return { version: createHash('sha256').update(JSON.stringify(data)).digest('hex'), ...data };
}

function withoutHiddenTests(problem) {
    const visible = problem.toObject();
    delete visible.checker; // could give the answer away
    delete visible.authorId;
    visible.testCases = visible.testCases.filter(testCase => testCase.isSample);
    return visible;
}

module.exports = ProblemService;