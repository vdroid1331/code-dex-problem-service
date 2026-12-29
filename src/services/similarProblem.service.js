const { createHash } = require('crypto');

const { EMBEDDING_BATCH } = require('codedex-shared/contracts');

const { LISTED } = require('../utils/problemState');
const { similarTo } = require('../utils/similarity');

const COUNT = 5;
/** Long enough for nearly all, and a full batch stays below what the free tier takes in a minute. */
const MAX_TEXT_LENGTH = 4000;
/** Only the order depends on what is remembered: a problem that was archived since then is never shown. */
const REMEMBER_MS = 5 * 60 * 1000;

class SimilarProblemService {

    constructor({ embeddingRepository, problemService, rememberMs = REMEMBER_MS }) {
        Object.assign(this, { embeddingRepository, problemService, rememberMs });
    }

    /** Up to five, the most similar first. */
    async getSimilar(problemId, user) {
        const { _id } = await this.problemService.getProblem(problemId);
        // Some more, in case one can't be read any more
        const ids = similarTo(String(_id), await this.#getAll(), COUNT * 2);
        const known = await this.problemService.getSummaries(ids, LISTED);
        const problems = ids.map(id => known.get(id)).filter(Boolean).slice(0, COUNT);
        return this.problemService.addProgress(problems, user);
    }

    /** Requests at the same time wait for the same answer. */
    #getAll() {
        if(!this.all || Date.now() - this.readAt > this.rememberMs) {
            this.readAt = Date.now();
            const all = this.all = this.embeddingRepository.getAll();
            all.catch(() => {
                if(this.all === all) this.all = undefined;
            });
        }
        return this.all;
    }

    /** What the AI service should make vectors of next. Only what everyone can read anyway. */
    async getMissing(model) {
        const outdated = await this.embeddingRepository.getOutdated(model, EMBEDDING_BATCH);
        const texts = outdated.map(problem => ({ problem, text: toText(problem) })).map(item => ({ ...item, hash: toHash(item.text) }));
        // Something else was changed, such as its tags. That costs no request
        const same = ({ problem: { known }, hash }) => known?.modelName === model && known.hash === hash;
        const seen = texts.filter(same);
        if(seen.length > 0) await this.embeddingRepository.markSeen(seen.map(({ problem }) => problem));
        return texts.filter(item => !same(item)).map(({ problem, hash, text }) => ({ problemId: String(problem._id), hash, text }));
    }

    async save({ model, items }) {
        const problems = new Map((await this.embeddingRepository.getTexts(items.map(({ problemId }) => problemId))).map(problem => [String(problem._id), problem]));
        // It may have been changed or archived since it was asked for
        const current = items.filter(({ problemId, hash }) => problems.has(problemId) && toHash(toText(problems.get(problemId))) === hash);
        if(current.length === 0) return;
        await this.embeddingRepository.save(current.map(({ problemId, hash, vector }) => ({
            problemId, modelName: model, hash, problemUpdatedAt: problems.get(problemId).updatedAt, vector: Buffer.from(Float32Array.from(vector).buffer)
        })));
        this.all = undefined;
    }
}

const toHash = text => createHash('sha256').update(text).digest('hex');

/** Images and links say nothing about a problem. */
const toText = ({ title, description }) => `${title}\n\n${description}`
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\]\([^)]*\)/g, ']').slice(0, MAX_TEXT_LENGTH);

module.exports = SimilarProblemService;
