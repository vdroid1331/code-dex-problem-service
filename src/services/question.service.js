const { BadRequestError, NotFoundError } = require('codedex-shared/server');

const { useLocalImages } = require('../utils/localImages');
const { CODE, isReadable, LISTED } = require('../utils/problemState');
const { personalize } = require('../generators');
const { check, toReview, toShown } = require('../utils/question');

/** Questions without code. Only for the submission service: it has the answers, and the keys stay here. */
class QuestionService {

    constructor({ problemRepository, listService }) {
        this.problemRepository = problemRepository;
        this.listService = listService;
    }

    /** As this user sees them, in the same order as the ids. The review is only for those who have answered. */
    async show({ userId, ids, hasReview, day }) {
        return (await this.#read(ids)).map(stored => {
            const problem = personalize(stored, userId, day);
            const { _id, title, slug, difficulty, description } = problem;
            return {
                problemId: String(_id), title, slug, difficulty, description: useLocalImages(description), question: toShown(problem, userId),
                ...(hasReview && { review: toReview(problem) })
            };
        });
    }

    async check({ userId, answers, day }) {
        const problems = await this.#read(answers.map(({ problemId }) => problemId));
        return problems.map((problem, i) => check(personalize(problem, userId, day), answers[i].answer));
    }

    /** At random, for a timed test. There can be fewer than `count`. */
    async pick({ userId, count, tag, difficulty, listId, solved, exclude = [] }) {
        const list = listId && await this.listService.getItems({ id: userId }, listId);
        const filter = { ...LISTED, kind: 'choice', ...(tag && { tags: tag }), ...(difficulty && { difficulty }) };
        const ids = await this.problemRepository.pickIds({ filter, among: list?.ids, count, solved, exclude });
        return { ids, ...(list && { listTitle: list.title }) };
    }

    async #read(ids) {
        const problems = new Map((await this.problemRepository.getMany(ids)).map(problem => [String(problem._id), problem]));
        return ids.map(id => {
            const problem = problems.get(id);
            if(!problem || !isReadable(problem)) throw new NotFoundError('Problem', id);
            if(CODE.kind.$in.includes(problem.kind ?? null)) throw new BadRequestError('This problem takes code');
            return problem;
        });
    }
}

module.exports = QuestionService;
