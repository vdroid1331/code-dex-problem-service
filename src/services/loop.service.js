const { LOOP_ROLES, loopSchema } = require('codedex-shared/contracts');
const { BadRequestError, NotFoundError } = require('codedex-shared/server');

const parsePagination = require('../utils/pagination');

/** What the study plan of a loop is called. scripts/plans/loopPlans.js makes them. */
const toPlanTitle = title => `All Rounds: ${title}`;

/** Interview loops: the rounds of a role, or of a role at a company. They come from files, and runs of them are in the submission service. */
class LoopService {

    constructor({ loops, listRepository }) {
        this.loops = loops;
        this.listRepository = listRepository;
    }

    /** `company` is one of them, or "none" for the general ones. */
    list(query) {
        const { page, limit } = parsePagination(query);
        const { role, company } = query;
        if(role !== undefined && !LOOP_ROLES.includes(role)) throw new BadRequestError(`role has to be one of ${LOOP_ROLES.join(', ')}`);
        const found = this.loops.filter(loop => (!role || loop.role === role) && (!company || (loop.company ?? 'none') === company));
        return {
            loops: found.slice((page - 1) * limit, page * limit).map(toSummary),
            pagination: { page, limit, total: found.length, totalPages: Math.ceil(found.length / limit) }
        };
    }

    /** All that have a loop of their own, by name. */
    listCompanies() {
        return [...new Set(this.loops.flatMap(({ company }) => company ?? []))].sort();
    }

    async get(slug) {
        const loop = this.#find(slug);
        const { title, sources, asOf, rounds } = loop;
        const lists = await this.listRepository.getSeeded([...new Set([toPlanTitle(title), ...rounds.flatMap(({ plans }) => plans.map(plan => plan.title))])]);
        const all = lists.find(list => list.title === toPlanTitle(title));
        return {
            ...toSummary(loop), sources, asOf, ...(all && { plan: { id: String(all._id), title: all.title } }),
            rounds: rounds.map(({ plans, ...round }) => ({ ...round, plans: plans.flatMap(plan => toPlan(plan, lists)) }))
        };
    }

    /** Only for the submission service, which starts the rounds. */
    getRounds(slug) {
        return loopSchema.parse(this.#find(slug));
    }

    #find(slug) {
        const loop = this.loops.find(loop => loop.slug === slug);
        if(!loop) throw new NotFoundError('Loop', slug);
        return loop;
    }
}

const toSummary = ({ slug, title, role, company, summary, rounds }) => ({ slug, title, role, company, summary, roundCount: rounds.length, minutes: rounds.reduce((sum, { minutes }) => sum + minutes, 0) });

/** Empty if the plan isn't here, because it needs problems that weren't imported. */
function toPlan({ title, section }, lists) {
    const list = lists.find(list => list.title === title);
    const start = section ? list?.items.findIndex(item => item.section === section) : 0;
    if(!list || start === -1) return [];
    return [{ id: String(list._id), title, ...(section && { section: { name: section, start } }) }];
}

module.exports = LoopService;
module.exports.toPlanTitle = toPlanTitle;
