const logger = require('../config/logger.config');
const BadRequest = require('../errors/badrequest.error');
const NotFound = require('../errors/notfound.error');
const { Problem } = require('../models');
const { isValidObjectId } = require('mongoose');

const DUPLICATE_KEY = 11000; // MongoDB's code for breaking a unique index

class ProblemRepository {

    async createProblem(problemData) {
        try {

            const problem = await Problem.create({
                title: problemData.title,
                slug: problemData.slug,
                tags: problemData.tags,
                description: problemData.description,
                difficulty: problemData.difficulty,
                editorial: problemData.editorial,
                codeStubs: problemData.codeStubs,
                testCases: (problemData.testCases) ? problemData.testCases : []
            });

            return problem;
        } catch(error) {
            console.log(error);
            if(error.code === DUPLICATE_KEY) {
                throw new BadRequest('slug', { slug: `Another problem already has the slug ${problemData.slug}` });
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
        try {
            const [problems, total] = await Promise.all([
                Problem.find(filter).select('title slug difficulty').sort({ _id: 1 }).skip(skip).limit(limit).lean(),
                Problem.countDocuments(filter)
            ]);
            return { problems, total };
        } catch(error) {
            console.log(error);
            throw error;
        }
    }

    async getProblem(id) {
        try {
            const problem = isValidObjectId(id) ? await Problem.findById(id) : null;
            if(!problem) {
                throw new NotFound("Problem", id);
            }
            return problem;
        } catch (error) {
            console.log(error);
            throw error;
        }
    } 

    async getProblemBySlug(slug) {
        try {
            const problem = await Problem.findOne({ slug });
            if(!problem) {
                throw new NotFound("Problem", slug);
            }
            return problem;
        } catch (error) {
            console.log(error);
            throw error;
        }
    }

    async deleteProblem(id) {
        try {
            const deletedProblem = await Problem.findByIdAndDelete(id);
            if(!deletedProblem) {
                logger.error(`Problem.Repository: Problem with id: ${id} not found in the db`);
                throw new NotFound("problem", id);
            }
            return deletedProblem;
        } catch (error) {
            console.log(error);
            throw error;
        }
    }

}

module.exports = ProblemRepository;