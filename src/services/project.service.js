const { DIFFICULTIES, PROJECT_KINDS, PROJECT_TRACKS } = require('codedex-shared/contracts');
const { BadRequestError, ConflictError, ForbiddenError, NotFoundError } = require('codedex-shared/server');

const parsePagination = require('../utils/pagination');

/** Projects. Like articles, they come from files. Users build them on their own computer, in their browser, or in the sandbox of the judge. */
class ProjectService {

    constructor({ articles, projects, problemRepository, problemService, learnProgressRepository, projectProgressRepository, discussionRepository, workspaceRepository }) {
        this.articles = articles;
        this.projects = projects;
        this.problemRepository = problemRepository;
        this.problemService = problemService;
        this.learnProgressRepository = learnProgressRepository;
        this.projectProgressRepository = projectProgressRepository;
        this.discussionRepository = discussionRepository;
        this.workspaceRepository = workspaceRepository;
    }

    async list(user, query) {
        const { page, limit } = parsePagination(query);
        const { kind, track, level } = query;
        if(kind !== undefined && !PROJECT_KINDS.includes(kind)) throw new BadRequestError(`kind has to be one of ${PROJECT_KINDS.join(', ')}`);
        if(track !== undefined && !PROJECT_TRACKS.includes(track)) throw new BadRequestError(`track has to be one of ${PROJECT_TRACKS.join(', ')}`);
        if(level !== undefined && !DIFFICULTIES.includes(level)) throw new BadRequestError(`level has to be one of ${DIFFICULTIES.join(', ')}`);
        const found = this.projects.filter(project => (!kind || project.kind === kind) && (!track || project.track === track) && (!level || project.level === level));
        const projects = await this.getSummaries(user, found.slice((page - 1) * limit, page * limit).map(({ slug }) => slug));
        return { projects, pagination: { page, limit, total: found.length, totalPages: Math.ceil(found.length / limit) } };
    }

    /** In the order of the slugs. */
    async getSummaries(user, slugs) {
        const progress = user && await this.projectProgressRepository.get(user.id, slugs);
        return slugs.map(slug => toSummary(this.#find(slug), progress && progress.get(slug)?.checked || user && new Set()));
    }

    async get(user, slug) {
        const project = this.#find(slug);
        const wanted = [...new Set(project.milestones.flatMap(({ solve }) => solve))];
        const [progress, learned, problems, post] = await Promise.all([
            user && this.projectProgressRepository.get(user.id, [slug]),
            user && this.learnProgressRepository.get(user.id),
            this.problemRepository.getSummariesBySlug(wanted),
            user && this.discussionRepository.findShown(user.id, slug)
        ]);
        await this.problemService.addProgress(problems, user);
        const { checked = new Set(), links = { repoUrl: '', demoUrl: '' } } = progress?.get(slug) ?? {};
        return {
            ...toSummary(project, user && checked),
            content: project.content,
            milestones: project.milestones.map(({ id, title, text, hints, checklist, tests, read, solve }) => ({
                id, title, text, hints, ...(tests && { tests }),
                checklist: checklist.map(item => ({ ...item, ...(user && { isChecked: checked.has(item.id) }) })),
                articles: read.map(name => {
                    const { slug, title, summary, topic, minutes } = this.articles.find(article => article.slug === name);
                    return { slug, title, summary, topic, minutes, ...(learned && { isRead: learned.read.has(slug) }) };
                }),
                problems: solve.flatMap(name => problems.find(problem => problem.slug === name) ?? [])
            })),
            ...(project.workspace && { workspace: toWorkspace(project.workspace) }),
            ...(user && { links }),
            ...(post && { postId: String(post._id) })
        };
    }

    async saveItem(user, slug, id, { isChecked }) {
        const project = this.#find(slug);
        if(project.workspace) throw new BadRequestError('The tests decide what is done here');
        if(!project.milestones.some(({ checklist }) => checklist.some(item => item.id === id))) throw new NotFoundError('Item', id);
        await this.projectProgressRepository.setChecked(user.id, slug, id, isChecked);
    }

    /** What the tests in the browser of the user have found. What has passed once stays done. The server can't check it, so it brings no coins. */
    async saveResults(user, slug, id, { passed }) {
        if(this.#findBuiltHere(slug).kind !== 'browser') throw new BadRequestError('The judge decides what is done here');
        await this.#savePassed(user.id, slug, id, passed);
    }

    async #savePassed(userId, slug, id, passed) {
        const milestone = this.#findMilestone(this.#findBuiltHere(slug), id);
        const known = milestone.checklist.map(item => item.id).filter(item => passed.includes(item));
        if(known.length > 0) await this.projectProgressRepository.addChecked(userId, slug, known);
    }

    /** For the submission service, which queues runs. Without a milestone, the whole program is meant. */
    getRunInfo(slug, id) {
        const project = this.#findInSandbox(slug);
        if(id !== undefined) this.#findMilestone(project, id);
        return { environment: project.workspace.sandbox.environment };
    }

    /** For the evaluator: the files as the user has saved them, and the tests of a milestone or the command. */
    async getRun(slug, { userId, milestone }) {
        const project = this.#findInSandbox(slug);
        const { files, setup, sandbox: { environment, command } } = project.workspace;
        const saved = await this.workspaceRepository.get(userId, slug);
        const found = milestone !== undefined && this.#findMilestone(project, milestone);
        return {
            environment, setup, files: saved?.files ?? files,
            tests: found ? found.tests.map(({ code }, i) => ({ id: found.checklist[i].id, code })) : [],
            ...(!found && { command: command.split(' ') })
        };
    }

    /** From the evaluator. */
    async savePassed(slug, id, { userId, passed }) {
        this.#findInSandbox(slug);
        await this.#savePassed(userId, slug, id, passed);
    }

    async getWorkspace(user, slug) {
        this.#findBuiltHere(slug);
        return await this.workspaceRepository.get(user.id, slug) ?? { version: 0 };
    }

    async saveWorkspace(user, slug, { files, version }) {
        this.#findBuiltHere(slug);
        const saved = await this.workspaceRepository.save(user.id, slug, files, version);
        if(saved === null) throw new ConflictError('There are newer files, from another tab or device');
        return { version: saved };
    }

    /** Back to the start. What was done stays done. */
    async deleteWorkspace(user, slug) {
        this.#findBuiltHere(slug);
        await this.workspaceRepository.delete(user.id, slug);
    }

    /** Copies the files for the readers of a post, so that they only change when the post does. */
    async showWorkspace(post) {
        if(!isBuiltHere(post.project)) return;
        const workspace = await this.workspaceRepository.get(post.authorId, post.project.slug);
        if(workspace) await this.workspaceRepository.show(post._id, workspace.files);
    }

    async getShownWorkspace({ _id, project, authorName }) {
        const files = isBuiltHere(project) && await this.workspaceRepository.getShown(_id);
        if(!files) throw new NotFoundError('Workspace', _id);
        return { title: project.title, authorName, files };
    }

    async deleteShownWorkspace(postId) {
        await this.workspaceRepository.deleteShown(postId);
    }

    /** Also in the post that shows it, if there is one. */
    async saveLinks(user, slug, links) {
        this.#find(slug);
        const post = await this.discussionRepository.findShown(user.id, slug);
        if(post && !links.repoUrl && !this.#find(slug).workspace) throw new BadRequestError('Your post leads to the code. Delete the post first');
        await this.projectProgressRepository.setLinks(user.id, slug, links);
        if(post) await this.discussionRepository.update('post', post._id, { 'project.repoUrl': links.repoUrl, 'project.demoUrl': links.demoUrl });
    }

    /** What a post about it says. Only for those who are done. */
    async getFinished(user, slug) {
        const project = this.#find(slug);
        const { checked = new Set(), links = { repoUrl: '', demoUrl: '' } } = (await this.projectProgressRepository.get(user.id, [slug])).get(slug) ?? {};
        if(countDone(project, checked) < project.milestones.length) throw new ForbiddenError('Finish all milestones first, then you can show your project.');
        if(project.workspace) {
            if(!await this.workspaceRepository.get(user.id, slug)) throw new BadRequestError('There are no files to show');
        } else if(!links.repoUrl) throw new BadRequestError('Add the address of your code first');
        return { slug, title: project.title, kind: project.kind, ...links };
    }

    /** As if the others didn't exist: nobody should come here with them. */
    #findInSandbox(slug) {
        const project = this.#find(slug);
        if(project.kind !== 'sandbox') throw new NotFoundError('Project', slug);
        return project;
    }

    #findMilestone({ milestones }, id) {
        const milestone = milestones.find(milestone => milestone.id === id);
        if(!milestone) throw new NotFoundError('Milestone', id);
        return milestone;
    }

    #findBuiltHere(slug) {
        const project = this.#find(slug);
        if(!project.workspace) throw new BadRequestError('This project is built on your own computer');
        return project;
    }

    #find(slug) {
        const found = this.projects.find(project => project.slug === slug);
        if(!found) throw new NotFoundError('Project', slug);
        return found;
    }
}

const countDone = ({ milestones }, checked) => milestones.filter(({ checklist }) => checklist.every(({ id }) => checked.has(id))).length;
/** With progress only if `checked` is given. */
function toSummary(project, checked) {
    const { kind, slug, title, summary, track, level, hours, skills, milestones } = project;
    return { kind, slug, title, summary, track, level, hours, skills, milestones: milestones.length, ...(checked && { done: countDone(project, checked) }) };
}

const isBuiltHere = project => ['browser', 'sandbox'].includes(project?.kind);
/** Without the solution. */
const toWorkspace = ({ files, setup, sandbox }) => ({ files, setup, ...(sandbox && { sandbox }) });

module.exports = ProjectService;
