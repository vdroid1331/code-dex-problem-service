const { BadRequestError, NotFoundError } = require('codedex-shared/server');
const { isValidObjectId, Types } = require('mongoose');

const { Problem } = require('../models');

const DUPLICATE_KEY = 11000; // MongoDB's code for breaking a unique index

class ProblemRepository {

    async createProblem(problemData) {
        try {

            const problem = await Problem.create({
                title: problemData.title,
                authorId: problemData.authorId,
                slug: problemData.slug,
                tags: problemData.tags,
                description: problemData.description,
                difficulty: problemData.difficulty,
                editorial: problemData.editorial,
                codeStubs: problemData.codeStubs,
                checker: problemData.checker,
                limits: problemData.limits,
                testCases: (problemData.testCases) ? problemData.testCases : []
            });

            return problem;
        } catch(error) {
            if(error.code === DUPLICATE_KEY) {
                throw new BadRequestError('Invalid structure for slug provided', { slug: `Another problem already has the slug ${problemData.slug}` });
            }
            if(error.name === 'ValidationError') {
                throw new BadRequestError(error.message);
            }
            throw error;
        }
    }

    async getTags() {
        const tags = await Problem.distinct('tags');
        // Problems from before tags existed add a null
        return tags.filter(Boolean).sort((a, b) => a.localeCompare(b));
    }

    /** Only what a list shows. Statements, stubs and tests come with getProblem. */
    async getProblems(filter, { skip, limit }) {
        const [problems, total] = await Promise.all([
            Problem.find(filter).select('title slug difficulty').sort({ _id: 1 }).skip(skip).limit(limit).lean(),
            Problem.countDocuments(filter)
        ]);
        return { problems, total };
    }

    /** For example { easy: 3, hard: 1 }. Of all problems, or of those with these ids. */
    async countByDifficulty(ids) {
        // Unlike find, aggregate doesn't turn text into ids
        const match = ids ? [{ $match: { _id: { $in: ids.filter(id => isValidObjectId(id)).map(id => new Types.ObjectId(id)) } } }] : [];
        const counts = await Problem.aggregate([...match, { $group: { _id: '$difficulty', count: { $sum: 1 } } }]);
        return Object.fromEntries(counts.map(({ _id, count }) => [_id, count]));
    }

    async getProblem(id) {
        const problem = isValidObjectId(id) ? await Problem.findById(id) : null;
        if(!problem) {
            throw new NotFoundError("Problem", id);
        }
        return problem;
    } 

    async getProblemBySlug(slug) {
        const problem = await Problem.findOne({ slug });
        if(!problem) {
            throw new NotFoundError("Problem", slug);
        }
        return problem;
    }

    async deleteProblem(id) {
        const deletedProblem = isValidObjectId(id) ? await Problem.findByIdAndDelete(id) : null;
        if(!deletedProblem) {
            throw new NotFoundError("Problem", id);
        }
        return deletedProblem;
    }

}

module.exports = ProblemRepository;
