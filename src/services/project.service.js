const { DIFFICULTIES, PROJECT_TRACKS } = require('codedex-shared/contracts');
const { BadRequestError, ForbiddenError, NotFoundError } = require('codedex-shared/server');

const parsePagination = require('../utils/pagination');

/** Guided projects. Like articles, they come from files. Users build them on their own computer, and CodeDex never runs or loads any of it. */
class ProjectService {

    constructor({ articles, projects, problemRepository, problemService, learnProgressRepository, projectProgressRepository, discussionRepository }) {
        this.articles = articles;
        this.projects = projects;
        this.problemRepository = problemRepository;
        this.problemService = problemService;
        this.learnProgressRepository = learnProgressRepository;
        this.projectProgressRepository = projectProgressRepository;
        this.discussionRepository = discussionRepository;
    }

    async list(user, query) {
        const { page, limit } = parsePagination(query);
        const { track, level } = query;
        if(track !== undefined && !PROJECT_TRACKS.includes(track)) throw new BadRequestError(`track has to be one of ${PROJECT_TRACKS.join(', ')}`);
        if(level !== undefined && !DIFFICULTIES.includes(level)) throw new BadRequestError(`level has to be one of ${DIFFICULTIES.join(', ')}`);
        const found = this.projects.filter(project => (!track || project.track === track) && (!level || project.level === level));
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
            milestones: project.milestones.map(({ id, title, text, hints, checklist, read, solve }) => ({
                id, title, text, hints,
                checklist: checklist.map(item => ({ ...item, ...(user && { isChecked: checked.has(item.id) }) })),
                articles: read.map(name => {
                    const { slug, title, summary, topic, minutes } = this.articles.find(article => article.slug === name);
                    return { slug, title, summary, topic, minutes, ...(learned && { isRead: learned.read.has(slug) }) };
                }),
                problems: solve.flatMap(name => problems.find(problem => problem.slug === name) ?? [])
            })),
            ...(user && { links }),
            ...(post && { postId: String(post._id) })
        };
    }

    async saveItem(user, slug, id, { isChecked }) {
        if(!this.#find(slug).milestones.some(({ checklist }) => checklist.some(item => item.id === id))) throw new NotFoundError('Item', id);
        await this.projectProgressRepository.setChecked(user.id, slug, id, isChecked);
    }

    /** Also in the post that shows it, if there is one. */
    async saveLinks(user, slug, links) {
        this.#find(slug);
        const post = await this.discussionRepository.findShown(user.id, slug);
        if(post && !links.repoUrl) throw new BadRequestError('Your post leads to the code. Delete the post first');
        await this.projectProgressRepository.setLinks(user.id, slug, links);
        if(post) await this.discussionRepository.update('post', post._id, { 'project.repoUrl': links.repoUrl, 'project.demoUrl': links.demoUrl });
    }

    /** What a post about it says. Only for those who are done. */
    async getFinished(user, slug) {
        const project = this.#find(slug);
        const { checked = new Set(), links } = (await this.projectProgressRepository.get(user.id, [slug])).get(slug) ?? {};
        if(countDone(project, checked) < project.milestones.length) throw new ForbiddenError('Finish all milestones first, then you can show your project.');
        if(!links.repoUrl) throw new BadRequestError('Add the address of your code first');
        return { slug, title: project.title, ...links };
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
    const { slug, title, summary, track, level, hours, skills, milestones } = project;
    return { slug, title, summary, track, level, hours, skills, milestones: milestones.length, ...(checked && { done: countDone(project, checked) }) };
}

module.exports = ProjectService;
