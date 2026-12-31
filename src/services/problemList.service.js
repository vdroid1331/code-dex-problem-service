const { LIST_KINDS, MAX_LIST_PROBLEMS, MAX_LISTS } = require('codedex-shared/contracts');
const { BadRequestError, checkPermissions, ConflictError, ForbiddenError, hasPermission, NotFoundError, UnauthorizedError } = require('codedex-shared/server');

const parsePagination = require('../utils/pagination');
const { parseText, escapeRegex } = require('../utils/problemFilter');

const VISIBLE = { isPublic: true, isHidden: false };
const FILTERS = {
    public: { ...VISIBLE, isCurated: false },
    curated: { ...VISIBLE, isCurated: true, recent: { $exists: false } },
    recent: { ...VISIBLE, isCurated: true, recent: { $exists: true } }
};
const OBJECT_ID = /^[0-9a-f]{24}$/;

/** Lists of problems: private, public, or recommended by an admin. */
class ProblemListService {

    constructor({ listRepository, problemService, audit }) {
        this.listRepository = listRepository;
        this.problemService = problemService;
        this.audit = audit;
    }

    async list(user, query) {
        const { page, limit } = parsePagination(query);
        const { kind = 'public', problemId } = query;
        if(!LIST_KINDS.includes(kind)) throw new BadRequestError(`kind has to be one of ${LIST_KINDS.join(', ')}`);
        if(kind === 'mine' && !user) throw new UnauthorizedError('Please log in to see your lists');
        const filter = kind === 'mine' ? { ownerId: user.id } : { ...FILTERS[kind] };
        const search = parseText('search', query.search);
        if(search) filter.title = { $regex: escapeRegex(search), $options: 'i' };

        const { lists, total } = await this.listRepository.list(filter, { skip: (page - 1) * limit, limit });
        return {
            lists: lists.map(list => ({
                ...toSummary(list),
                ...(problemId && { hasProblem: list.items.some(item => String(item.problemId) === problemId) })
            })),
            pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
        };
    }

    /** Its problems come in pages, too. */
    async get(user, id, query) {
        const { page, limit } = parsePagination(query);
        return this.#describe(user, await this.#read(user, id), { page, limit });
    }

    /** The ids of its problems, if this user may read it. */
    async getItems(user, id) {
        const { title, items } = await this.#read({ permissions: [], ...user }, id);
        return { title, ids: items.map(({ problemId }) => String(problemId)) };
    }

    async create(user, { title, description, isPublic }) {
        if(await this.listRepository.countOf(user.id) >= MAX_LISTS) throw new ConflictError(`You can have at most ${MAX_LISTS} lists`);
        return toSummary(await this.listRepository.create({ ownerId: user.id, ownerName: user.username, title, description, isPublic }));
    }

    async save(user, id, { baseVersion, items, ...fields }) {
        const list = await this.#readForEditing(user, id);
        const known = new Set(list.items.map(({ problemId }) => String(problemId)));
        await this.#checkProblems(items.map(({ problemId }) => problemId).filter(problemId => !known.has(problemId)));
        // Otherwise it could be recommended first, and get other contents later
        const isCurated = list.isCurated && fields.isPublic && hasPermission(user, 'problem:publish');
        if(list.ownerId !== user.id) {
            await this.audit({ actorId: user.id, action: 'list.save', target: `list:${id}`, before: { title: list.title }, after: { title: fields.title }, ip: user.ip });
        }
        return toSummary(await this.#update(id, baseVersion, { ...fields, items, isCurated }));
    }

    async addProblem(user, id, problemId) {
        const list = await this.#readForEditing(user, id);
        if(list.items.some(item => String(item.problemId) === problemId)) return toSummary(list);
        await this.#checkProblems([problemId]);
        if(list.items.length >= MAX_LIST_PROBLEMS) throw new ConflictError(`A list can have at most ${MAX_LIST_PROBLEMS} problems`);
        // In the last section, like everything that is written below it
        const section = list.items.at(-1)?.section;
        return this.save(user, id, toSaved(list, [...list.items, { problemId, ...(section && { section }) }]));
    }

    async removeProblem(user, id, problemId) {
        const list = await this.#readForEditing(user, id);
        return this.save(user, id, toSaved(list, list.items.filter(item => String(item.problemId) !== problemId)));
    }

    async delete(user, id) {
        const list = await this.#readForEditing(user, id);
        if(list.ownerId !== user.id) {
            await this.audit({ actorId: user.id, action: 'list.delete', target: `list:${id}`, before: { title: list.title }, ip: user.ip });
        }
        await this.listRepository.delete(id);
    }

    async setCurated(user, id, { isCurated }) {
        checkPermissions(user, 'problem:publish');
        const list = await this.#read(user, id);
        if(isCurated && (!list.isPublic || list.isHidden)) throw new ConflictError('Only public lists can be recommended');
        await this.audit({ actorId: user.id, action: 'list.curate', target: `list:${id}`, before: { isCurated: list.isCurated }, after: { title: list.title, isCurated }, ip: user.ip });
        return toSummary(await this.#update(id, list.version, { isCurated }));
    }

    async setHidden(user, id, { isHidden }) {
        checkPermissions(user, 'discussion:moderate');
        const list = await this.#read(user, id);
        await this.audit({ actorId: user.id, action: 'list.hide', target: `list:${id}`, before: { isHidden: list.isHidden }, after: { title: list.title, isHidden }, ip: user.ip });
        return toSummary(await this.#update(id, list.version, { isHidden, ...(isHidden && { isCurated: false }) }));
    }

    /** Private lists look as if they didn't exist. Moderators still find the ones that were hidden. */
    async #read(user, id) {
        const list = OBJECT_ID.test(id) ? await this.listRepository.get(id) : null;
        const mayRead = list && (isOwner(user, list) || (list.isPublic && (!list.isHidden || (user && hasPermission(user, 'discussion:moderate')))));
        if(!mayRead) throw new NotFoundError('List', id);
        return list;
    }

    async #readForEditing(user, id) {
        const list = await this.#read(user, id);
        if(!mayEdit(user, list)) throw new ForbiddenError();
        return list;
    }

    async #checkProblems(ids) {
        if(ids.length === 0) return;
        const problems = await this.problemService.getSummaries(ids);
        const missing = ids.find(id => !problems.has(id));
        if(missing) throw new NotFoundError('Problem', missing);
    }

    async #update(id, version, changes) {
        const list = await this.listRepository.update(id, version, changes);
        if(!list) throw new ConflictError('This list was changed in the meantime. Load it again.');
        return list;
    }

    async #describe(user, list, { page, limit }) {
        const summaries = await this.problemService.getSummaries(list.items.map(({ problemId }) => problemId));
        const problems = list.items.flatMap(({ problemId, section }) => {
            const problem = summaries.get(String(problemId));
            return problem ? [{ ...problem, ...(section && { section }) }] : [];
        });
        await this.problemService.addProgress(problems, user);
        const total = problems.length;
        return {
            list: {
                ...toSummary(list), count: total, version: list.version, isOwn: isOwner(user, list), mayEdit: mayEdit(user, list),
                ...(problems[0]?.progress && { solved: problems.filter(isFinished).length }),
                problems: problems.slice((page - 1) * limit, page * limit),
                sections: toSections(problems),
                ...(list.missing?.length > 0 && { missing: list.missing }),
                ...(list.recent && { recent: list.recent })
            },
            pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
        };
    }
}

/** Nobody judges written answers, but a plan with them has an end, too. */
const isFinished = ({ progress }) => progress === 'solved' || progress === 'done';
const isOwner = (user, { ownerId }) => user !== undefined && ownerId === user.id;
/** Recommended lists belong to everyone who may publish problems. */
const mayEdit = (user, list) => isOwner(user, list) || (user !== undefined && list.isCurated && hasPermission(user, 'problem:publish'));

/** Problems next to each other with the same section belong together. */
function toSections(problems) {
    if(!problems.some(({ section }) => section)) return [];
    const sections = [];
    problems.forEach(({ section, progress }, start) => {
        if(start === 0 || sections.at(-1).name !== section) {
            sections.push({ ...(section && { name: section }), start, count: 0, ...(progress && { solved: 0 }) });
        }
        const last = sections.at(-1);
        last.count++;
        if(isFinished({ progress })) last.solved++;
    });
    return sections;
}

const toSaved = ({ title, description, isPublic, version }, items) =>
    ({ title, description, isPublic, baseVersion: version, items: items.map(item => ({ ...item, problemId: String(item.problemId) })) });

function toSummary({ _id, title, description, items, ownerName, isPublic, isCurated, isHidden, updatedAt }) {
    return { id: String(_id), title, description, count: items.length, ownerName, isPublic, isCurated, isHidden, updatedAt: updatedAt.toISOString() };
}

module.exports = ProblemListService;
