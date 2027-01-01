const { COMMENT_SORTS, fitsTopic, LANGUAGES, POST_KINDS, POST_SORTS, POST_TOPICS, THREAD } = require('codedex-shared/contracts');
const { BadRequestError, ConflictError, ForbiddenError, hasPermission, NotFoundError, TooManyRequestsError } = require('codedex-shared/server');

const toExcerpt = require('../utils/excerpt');
const parsePagination = require('../utils/pagination');
const { escapeRegex, parseText } = require('../utils/problemFilter');

const OBJECT_ID = /^[0-9a-f]{24}$/;
const MAX_PER_HOUR = { post: 10, comment: 60 };
const SORTS = {
    post: { active: { activeAt: -1, _id: -1 }, new: { createdAt: -1, _id: -1 }, top: { score: -1, _id: -1 } },
    comment: { top: { score: -1, _id: 1 }, new: { _id: -1 } }
};
const NAMES = { post: 'Post', comment: 'Comment' };

/** What users write to each other: posts, comments and votes. */
class DiscussionService {

    constructor({ discussionRepository, problemService, projectService, fetchProgress, notify }) {
        this.discussionRepository = discussionRepository;
        this.problemService = problemService;
        this.projectService = projectService;
        this.fetchProgress = fetchProgress;
        this.notify = notify;
    }

    async listPosts(user, query) {
        const paging = parsePagination(query);
        const sort = parseOneOf('sort', query.sort, POST_SORTS) ?? 'active';
        const kind = parseOneOf('kind', query.kind, POST_KINDS);
        const topic = parseOneOf('topic', query.topic, POST_TOPICS);
        const language = parseOneOf('language', query.language, LANGUAGES);
        const tag = parseText('tag', query.tag).toLowerCase();
        const company = toKey(parseText('company', query.company));
        const problemId = parseText('problemId', query.problemId);
        const project = parseText('project', query.project);
        const authorId = parseText('author', query.author);
        const search = parseText('search', query.search);
        if(problemId && !OBJECT_ID.test(problemId)) throw new BadRequestError('problemId has to be an id');

        const isOwn = user !== undefined && authorId === user.id;
        const title = { $regex: escapeRegex(search), $options: 'i' };
        const filter = {
            kind: topic ? 'general' : kind ?? { $in: POST_KINDS },
            ...(topic && { topic: topic === 'general' ? { $in: [topic, null] } : topic }), // older ones have none
            ...(problemId && { problemId }), ...(project && { 'project.slug': project }), ...(language && { language }), ...(tag && { tags: tag }), ...(company && { 'job.companyKey': company }),
            ...(search && { $or: [{ title }, { 'job.company': title }] }),
            // Or everyone could look up who wrote an anonymous post. Users still find their own
            ...(authorId && { authorId, ...(!isOwn && { isAnonymous: { $ne: true } }) }),
            ...(!isOwn && { isHidden: false })
        };
        const { items, total } = await this.discussionRepository.list('post', filter, SORTS.post[sort], toRange(paging));
        return { posts: await this.#describePosts(user, items), pagination: toPagination(paging, total) };
    }

    /** Companies that posts are about, to choose from. */
    async listCompanies(query) {
        const paging = parsePagination(query);
        const topic = parseOneOf('topic', query.topic, POST_TOPICS);
        const { items, total } = await this.discussionRepository.listCompanies({ 'job.companyKey': { $exists: true }, isHidden: false, ...(topic && { topic }) }, toRange(paging));
        return { companies: items, pagination: toPagination(paging, total) };
    }

    /** What the comments below a problem belong to. */
    async getThread(user, problemId) {
        const problem = OBJECT_ID.test(problemId) ? (await this.problemService.getSummaries([problemId])).get(problemId) : undefined;
        if(!problem) throw new NotFoundError('Problem', problemId);
        const thread = await this.discussionRepository.getThread(problemId, problem.title);
        return { ...(await this.#describePosts(user, [thread]))[0], body: '' };
    }

    async getPost(user, id) {
        const post = await this.read(user, 'post', id);
        return { ...(await this.#describePosts(user, [post]))[0], body: post.body };
    }

    async createPost(user, { kind, problemId, topic = 'general', title, body, language, tags, job, isAnonymous, project }) {
        if(problemId) {
            if(!(await this.problemService.getSummaries([problemId])).has(problemId)) throw new NotFoundError('Problem', problemId);
            if(kind === 'solution' && !(await this.fetchProgress(user.id)).solved.includes(problemId)) {
                throw new ForbiddenError('Solve this problem first, then you can share your solution.');
            }
        }
        const shown = project && await this.projectService.getFinished(user, project);
        await this.#checkSpeed(user, 'post');
        const post = await this.#create({
            kind, problemId, title, body, tags, isAnonymous, ...(kind === 'general' && { topic, job: toStoredJob(job), project: shown }), ...(kind === 'solution' && { language }),
            authorId: user.id, authorName: nameOf(user)
        });
        if(shown) await this.projectService.showWorkspace(post);
        return this.getPost(user, String(post._id));
    }

    async #create(post) {
        try {
            return await this.discussionRepository.createPost(post);
        } catch(error) {
            if(error.code !== 11000) throw error;
            throw new ConflictError('You show this project already. Edit your post instead');
        }
    }

    async savePost(user, id, { title, body, language, tags, job }) {
        const post = await this.#readOwn(user, 'post', id);
        const { kind, topic } = post;
        if(!fitsTopic(topic, job)) throw new BadRequestError('This needs the company and role, and for compensation the pay');
        await this.discussionRepository.update('post', id, { title, body, tags, ...(job && { job: toStoredJob(job) }), ...(kind === 'solution' && language && { language }), editedAt: new Date() });
        if(topic === 'project') await this.projectService.showWorkspace(post);
        return this.getPost(user, id);
    }

    /** The files that a post shows, for those who can read it. */
    async getWorkspace(user, id) {
        return this.projectService.getShownWorkspace(await this.read(user, 'post', id));
    }

    /** With all its comments. */
    async deletePost(user, id) {
        const { topic } = await this.#readOwn(user, 'post', id);
        await this.discussionRepository.deletePost(id);
        if(topic === 'project') await this.projectService.deleteShownWorkspace(id);
    }

    async listComments(user, postId, query) {
        const post = await this.read(user, 'post', postId);
        const sort = parseOneOf('sort', query.sort, COMMENT_SORTS) ?? 'top';
        return this.#listComments(user, { postId: post._id, parentId: null }, SORTS.comment[sort], query);
    }

    /** In the order they were written, like a conversation. */
    async listReplies(user, commentId, query) {
        const comment = await this.#readComment(user, commentId);
        return this.#listComments(user, { parentId: comment._id }, { _id: 1 }, query);
    }

    async createComment(user, postId, { body, parentId }) {
        const post = await this.read(user, 'post', postId);
        let answered, parent;
        if(parentId) {
            parent = await this.read(user, 'comment', parentId);
            if(String(parent.postId) !== postId) throw new NotFoundError('Comment', parentId);
            answered = parent.parentId ?? parent._id;
        }
        await this.#checkSpeed(user, 'comment');
        const comment = await this.discussionRepository.createComment({ postId, parentId: answered, body, authorId: user.id, authorName: nameOf(user) });
        if(!comment) throw new NotFoundError('Comment', parentId ?? postId);
        this.#tellAbout(comment, post, parent);
        return toComment(comment, user, 0);
    }

    /** A reply is only for the one it answers. */
    #tellAbout({ authorId, authorName }, post, parent) {
        const recipient = (parent ?? post).authorId;
        // Somebody else can't read what is below a hidden post
        if(!recipient || recipient === authorId || (post.isHidden && recipient !== post.authorId)) return;
        this.notify(recipient, { kind: parent ? 'reply' : 'comment', postId: String(post._id), title: post.title, by: authorName });
    }

    async saveComment(user, id, { body }) {
        await this.#readOwn(user, 'comment', id);
        const comment = await this.discussionRepository.update('comment', id, { body, editedAt: new Date() });
        const votes = await this.discussionRepository.getVotes(user.id, [id]);
        return toComment(comment, user, votes.get(id));
    }

    async deleteComment(user, id) {
        await this.discussionRepository.deleteComment(await this.#readOwn(user, 'comment', id));
    }

    async vote(user, type, id, { value }) {
        const target = await this.readWritten(user, type, id);
        if(target.authorId === user.id) throw new ForbiddenError('You can\'t vote for yourself');
        return { score: await this.discussionRepository.vote(type, target, user.id, value), myVote: value };
    }

    /** What is hidden looks as if it didn't exist, except to its author and moderators. */
    async read(user, type, id) {
        const target = OBJECT_ID.test(id) ? await this.discussionRepository.get(type, id) : null;
        if(!target || target.isDeleted || !maySee(user, target)) throw new NotFoundError(NAMES[type], id);
        // Nothing below a hidden post can be read either
        if(type === 'comment') await this.read(user, 'post', String(target.postId));
        return target;
    }

    /** Only what a user wrote, to vote for or to report. */
    async readWritten(user, type, id) {
        const target = await this.read(user, type, id);
        if(target.kind === THREAD) throw new NotFoundError(NAMES[type], id);
        return target;
    }

    /** Also one that only stays for its replies. */
    async #readComment(user, id) {
        const comment = OBJECT_ID.test(id) ? await this.discussionRepository.get('comment', id) : null;
        if(!comment) throw new NotFoundError('Comment', id);
        await this.read(user, 'post', String(comment.postId));
        return comment;
    }

    async #readOwn(user, type, id) {
        const target = await this.read(user, type, id);
        if(target.authorId !== user.id) throw new ForbiddenError();
        return target;
    }

    async #checkSpeed(user, type) {
        if(await this.discussionRepository.countInLastHour(type, user.id) >= MAX_PER_HOUR[type]) {
            throw new TooManyRequestsError(`You can write ${MAX_PER_HOUR[type]} ${type}s in an hour. Please wait a while.`);
        }
    }

    async #listComments(user, filter, sort, query) {
        const paging = parsePagination(query);
        const { items, total } = await this.discussionRepository.list('comment', filter, sort, toRange(paging));
        const votes = await this.#getVotes(user, items);
        return { comments: items.map(item => toComment(item, user, votes?.get(String(item._id)))), pagination: toPagination(paging, total) };
    }

    async #describePosts(user, posts) {
        const [problems, votes] = await Promise.all([
            this.problemService.getSummaries(posts.flatMap(({ problemId }) => problemId ?? [])),
            this.#getVotes(user, posts)
        ]);
        return posts.map(post => ({
            ...toWritten(post, user, votes?.get(String(post._id))),
            kind: post.kind, title: post.title, language: post.language, tags: post.tags ?? [], excerpt: toExcerpt(post.start ?? post.body),
            ...(post.kind === 'general' && { topic: post.topic ?? 'general', job: toJob(post.job), project: post.project }),
            commentCount: post.commentCount,
            activeAt: post.activeAt.toISOString(),
            problem: problems.get(String(post.problemId))
        }));
    }

    #getVotes(user, items) {
        return user && this.discussionRepository.getVotes(user.id, items.map(({ _id }) => _id));
    }
}

const isModerator = user => user !== undefined && hasPermission(user, 'discussion:moderate');
const maySee = (user, { isHidden, authorId }) => !isHidden || authorId === user?.id || isModerator(user);
/** Tokens from before version 1.5 have no name. They run out after 15 minutes. */
const nameOf = ({ username }) => {
    if(!username) throw new BadRequestError('Please log in again');
    return username;
};

const toKey = company => company.trim().replace(/\s+/g, ' ').toLowerCase();
const toStoredJob = job => job && { ...job, companyKey: toKey(job.company) };
const toJob = ({ companyKey, ...job } = {}) => (companyKey ? job : undefined);

const toRange = ({ page, limit }) => ({ skip: (page - 1) * limit, limit });
const toPagination = ({ page, limit }, total) => ({ page, limit, total, totalPages: Math.ceil(total / limit) });

function parseOneOf(name, value, values) {
    if(value === undefined || value === '') return undefined;
    if(!values.includes(value)) throw new BadRequestError(`${name} has to be one of ${values.join(', ')}`);
    return value;
}

function toWritten({ _id, authorId, authorName, isAnonymous = false, score, createdAt, editedAt, isHidden }, user, myVote = 0) {
    const isSecret = isAnonymous && authorId !== user?.id;
    return {
        id: String(_id), authorId: isSecret ? '' : authorId, authorName: isSecret ? 'Anonymous' : authorName, isAnonymous, score, isHidden,
        createdAt: createdAt.toISOString(),
        ...(editedAt && { editedAt: editedAt.toISOString() }),
        ...(user && { myVote })
    };
}

function toComment(comment, user, myVote) {
    const { postId, parentId, body, replyCount, isDeleted } = comment;
    return {
        ...toWritten(comment, user, myVote),
        postId: String(postId), ...(parentId && { parentId: String(parentId) }),
        body: maySee(user, comment) ? body : '',
        replyCount, isDeleted
    };
}

module.exports = DiscussionService;
