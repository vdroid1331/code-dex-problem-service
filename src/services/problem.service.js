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

    async createProblem(problemData) {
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

    /**
     * Includes the hidden test cases. Only for other services, never for users.
     */
    async getProblemForJudge(problemId) {
        return this.problemRepository.getProblem(problemId);
    }

    async deleteProblem(problemId) {
        const problem = await this.problemRepository.deleteProblem(problemId);
        return withoutHiddenTests(problem);
    }

}

function withoutHiddenTests(problem) {
    const visible = problem.toObject();
    visible.testCases = visible.testCases.filter(testCase => testCase.isSample);
    return visible;
}

module.exports = ProblemService;