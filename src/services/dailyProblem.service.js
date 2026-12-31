const { startOfDay, toDay } = require('codedex-shared/contracts');
const { NotFoundError } = require('codedex-shared/server');

const { LISTED } = require('../utils/problemState');

const DAY_MS = 24 * 60 * 60 * 1000;

/** Chosen by the first request of a day, so there is no timer that could fail. */
class DailyProblemService {

    constructor({ dailyRepository, problemRepository, problemService }) {
        this.dailyRepository = dailyRepository;
        this.problemRepository = problemRepository;
        this.problemService = problemService;
    }

    async getToday(user, now = Date.now()) {
        const date = toDay(now);
        const problem = await this.#getOrChoose(date);
        await this.problemService.addProgress([problem], user);
        return { date, endsAt: new Date(startOfDay(date).getTime() + DAY_MS).toISOString(), problem };
    }

    /** Undefined if nobody has asked for it on that day. */
    async getIdOf(date) {
        const id = await this.dailyRepository.get(date);
        return id && String(id);
    }

    async #getOrChoose(date) {
        let id = await this.dailyRepository.get(date);
        let problem = id && await this.#getListed(id);
        if(!problem) {
            const next = await this.dailyRepository.findNext();
            if(!next) throw new NotFoundError('Problem', 'of the day');
            id = id ? await this.dailyRepository.replace(date, id, next) : await this.dailyRepository.choose(date, next);
            problem = await this.#getListed(id);
        }
        if(!problem) throw new NotFoundError('Problem', 'of the day'); // archived just now
        return problem;
    }

    async #getListed(id) {
        return (await this.problemRepository.getSummaries([id], LISTED))[0];
    }
}

module.exports = DailyProblemService;
