const { ARTICLE_TOPICS } = require('codedex-shared/contracts');
const { BadRequestError, NotFoundError } = require('codedex-shared/server');

const parsePagination = require('../utils/pagination');
const { parseText } = require('../utils/problemFilter');

/** Articles and roadmaps. They come from files, so they are always as new as the code. Only the progress of users is in the database. */
class LearnService {

    constructor({ articles, roadmaps, problemRepository, listRepository, progressRepository, problemService, projectService }) {
        this.articles = articles;
        this.roadmaps = roadmaps;
        this.problemRepository = problemRepository;
        this.listRepository = listRepository;
        this.progressRepository = progressRepository;
        this.problemService = problemService;
        this.projectService = projectService;
    }

    async listArticles(user, query) {
        const { page, limit } = parsePagination(query);
        const { topic } = query;
        if(topic !== undefined && !ARTICLE_TOPICS.includes(topic)) throw new BadRequestError(`topic has to be one of ${ARTICLE_TOPICS.join(', ')}`);
        const search = parseText('search', query.search)?.toLowerCase();
        const found = this.articles.filter(article => (!topic || article.topic === topic)
            && (!search || [article.title, article.summary].some(text => text.toLowerCase().includes(search))));
        const progress = await this.#getProgress(user);
        return { articles: found.slice((page - 1) * limit, page * limit).map(article => toSummary(article, progress)), pagination: toPagination(page, limit, found.length) };
    }

    async getArticle(user, slug) {
        const article = this.#find(this.articles, 'Article', slug);
        const [progress, quiz] = await Promise.all([this.#getProgress(user), this.problemRepository.getSummariesBySlug(article.quiz)]);
        await this.problemService.addProgress(quiz, user);
        const next = this.articles[this.articles.indexOf(article) + 1];
        return {
            ...toSummary(article, progress),
            content: article.content,
            quiz: inOrder(article.quiz, quiz),
            ...(next?.topic === article.topic && { next: { slug: next.slug, title: next.title } }),
            roadmaps: this.roadmaps.filter(({ stages }) => stages.some(({ steps }) => steps.some(({ read }) => read.includes(slug)))).map(({ slug, title }) => ({ slug, title }))
        };
    }

    async saveRead(user, slug, { isRead }) {
        this.#find(this.articles, 'Article', slug);
        await this.progressRepository.set(user.id, 'read', slug, isRead);
    }

    async listRoadmaps(user, query) {
        const { page, limit } = parsePagination(query);
        const roadmaps = this.roadmaps.slice((page - 1) * limit, page * limit);
        const details = user ? await this.#describe(user, roadmaps) : roadmaps.map(toRoadmap);
        return { roadmaps: details.map(({ stages, ...summary }) => summary), pagination: toPagination(page, limit, this.roadmaps.length) };
    }

    async getRoadmap(user, slug) {
        const [details] = await this.#describe(user, [this.#find(this.roadmaps, 'Roadmap', slug)]);
        return details;
    }

    async saveKnown(user, slug, id, { isKnown }) {
        const { stages } = this.#find(this.roadmaps, 'Roadmap', slug);
        if(!stages.some(({ steps }) => steps.some(step => step.id === id))) throw new NotFoundError('Step', id);
        await this.progressRepository.set(user.id, 'known', `${slug}/${id}`, isKnown);
    }

    #find(all, name, slug) {
        const found = all.find(item => item.slug === slug);
        if(!found) throw new NotFoundError(name, slug);
        return found;
    }

    #getProgress(user) {
        return user && this.progressRepository.get(user.id);
    }

    /** With what each step has, and how far the user is. Loads all of it at once. */
    async #describe(user, roadmaps) {
        const steps = roadmaps.flatMap(({ stages }) => stages.flatMap(({ steps }) => steps));
        const builds = [...new Set(steps.flatMap(({ build }) => build))];
        const [progress, problems, projects, lists] = await Promise.all([
            this.#getProgress(user),
            this.problemRepository.getSummariesBySlug([...new Set(steps.flatMap(({ solve }) => solve))]),
            this.projectService.getSummaries(user, builds),
            this.listRepository.getSeeded([...new Set(steps.flatMap(({ plans }) => plans.map(({ title }) => title)))])
        ]);
        const ids = [...new Set(lists.flatMap(({ items }) => items.map(({ problemId }) => String(problemId))))].map(_id => ({ _id }));
        await this.problemService.addProgress([...problems, ...ids], user);
        // Nobody knows while the submission service is down
        const isCounted = user !== undefined && [...problems, ...ids].every(({ progress }) => progress);
        const solved = new Set(ids.filter(isFinished).map(({ _id }) => _id));

        const describe = (roadmap, { id, title, text, after, read, solve, build, plans }) => {
            const articles = read.map(slug => toSummary(this.articles.find(article => article.slug === slug), progress));
            const chosen = inOrder(solve, problems);
            const built = build.map(slug => projects.find(project => project.slug === slug));
            const parts = plans.flatMap(plan => toPlan(plan, lists, isCounted && solved));
            const total = articles.length + chosen.length + built.length + sum(parts.map(({ goal }) => goal));
            const done = articles.filter(({ isRead }) => isRead).length + chosen.filter(isFinished).length + built.filter(({ done, milestones }) => done === milestones).length + sum(parts.map(({ goal, solved }) => Math.min(goal, solved)));
            const isKnown = progress?.known.has(`${roadmap.slug}/${id}`);
            return {
                id, title, text, after, articles, problems: chosen, projects: built, plans: parts, total,
                ...(isCounted && { done, isDone: isKnown || done >= total }),
                ...(isKnown && { isKnown })
            };
        };
        return roadmaps.map(roadmap => {
            const stages = roadmap.stages.map(({ title, steps }) => ({ title, steps: steps.map(step => describe(roadmap, step)) }));
            return { ...toRoadmap(roadmap), ...(isCounted && { done: stages.flatMap(({ steps }) => steps).filter(({ isDone }) => isDone).length }), stages };
        });
    }
}

const sum = numbers => numbers.reduce((total, number) => total + number, 0);
const isFinished = ({ progress }) => progress === 'solved' || progress === 'done';
const inOrder = (slugs, problems) => slugs.flatMap(slug => problems.find(problem => problem.slug === slug) ?? []);
const toPagination = (page, limit, total) => ({ page, limit, total, totalPages: Math.ceil(total / limit) });
const toRoadmap = ({ slug, title, summary, duration, stages }) => ({ slug, title, summary, duration, steps: sum(stages.map(({ steps }) => steps.length)) });
const toSummary = ({ slug, title, summary, topic, minutes }, progress) => ({ slug, title, summary, topic, minutes, ...(progress && { isRead: progress.read.has(slug) }) });

/** Empty if the plan isn't here, because it needs problems that weren't imported. */
function toPlan({ title, section, goal }, lists, solved) {
    const list = lists.find(list => list.title === title);
    const items = list?.items.filter(item => !section || item.section === section) ?? [];
    if(items.length === 0) return [];
    return [{
        id: String(list._id), title,
        ...(section && { section: { name: section, start: list.items.indexOf(items[0]) } }),
        goal: Math.min(goal, items.length),
        ...(solved && { solved: items.filter(({ problemId }) => solved.has(String(problemId))).length })
    }];
}

module.exports = LearnService;
