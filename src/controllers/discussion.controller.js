const {
    createCommentSchema, createPostSchema, createReportSchema, decideReportSchema, saveCommentSchema, savePostSchema, setHiddenSchema, voteSchema
} = require('codedex-shared/contracts');
const { createAuditor, parseBody } = require('codedex-shared/server');

const { fetchProgress } = require('../apis/submissionApi');
const { createProjectService } = require('../config/projects');
const logger = require('../config/logger');
const { AUTH_SERVICE_URL, INTERNAL_API_KEY } = require('../config/server.config');
const notify = require('../queues/notificationQueue');
const { DiscussionRepository, ModerationRepository, ProblemRepository } = require('../repositories');
const { DiscussionService, ModerationService, ProblemService } = require('../services');
const { answer, userOf } = require('../utils/answer');

const discussionRepository = new DiscussionRepository();
const discussions = new DiscussionService({
    discussionRepository, fetchProgress, notify, problemService: new ProblemService(new ProblemRepository(), fetchProgress),
    projectService: createProjectService()
});
const moderation = new ModerationService({
    moderationRepository: new ModerationRepository(), discussionRepository, discussionService: discussions, notify,
    audit: createAuditor({ url: AUTH_SERVICE_URL, key: INTERNAL_API_KEY, logger })
});

module.exports = {
    listPosts: answer(async req => {
        const { posts: data, pagination } = await discussions.listPosts(req.user, req.query);
        return { data, pagination };
    }),
    listCompanies: answer(async req => {
        const { companies: data, pagination } = await discussions.listCompanies(req.query);
        return { data, pagination };
    }),
    getThread: answer(async req => ({ data: await discussions.getThread(req.user, req.params.id) })),
    getWorkspace: answer(async req => ({ data: await discussions.getWorkspace(req.user, req.params.id) })),
    getPost: answer(async req => ({ data: await discussions.getPost(req.user, req.params.id) })),
    createPost: answer(async req => ({ data: await discussions.createPost(req.user, parseBody(createPostSchema, req.body)) }), 201),
    savePost: answer(async req => ({ data: await discussions.savePost(req.user, req.params.id, parseBody(savePostSchema, req.body)) })),
    deletePost: answer(req => discussions.deletePost(req.user, req.params.id)),

    listComments: answer(async req => {
        const { comments: data, pagination } = await discussions.listComments(req.user, req.params.id, req.query);
        return { data, pagination };
    }),
    listReplies: answer(async req => {
        const { comments: data, pagination } = await discussions.listReplies(req.user, req.params.id, req.query);
        return { data, pagination };
    }),
    createComment: answer(async req => ({ data: await discussions.createComment(req.user, req.params.id, parseBody(createCommentSchema, req.body)) }), 201),
    saveComment: answer(async req => ({ data: await discussions.saveComment(req.user, req.params.id, parseBody(saveCommentSchema, req.body)) })),
    deleteComment: answer(req => discussions.deleteComment(req.user, req.params.id)),

    // The same for posts and comments
    vote: type => answer(async req => ({ data: await discussions.vote(req.user, type, req.params.id, parseBody(voteSchema, req.body)) })),
    report: type => answer(req => moderation.report(req.user, type, req.params.id, parseBody(createReportSchema, req.body)), 201),
    setHidden: type => answer(req => moderation.setHidden(userOf(req), type, req.params.id, parseBody(setHiddenSchema, req.body))),

    listReports: answer(async req => {
        const { cases: data, pagination } = await moderation.listReports(req.user, req.query);
        return { data, pagination };
    }),
    decideReport: answer(async req => ({ data: await moderation.decide(userOf(req), req.params.id, parseBody(decideReportSchema, req.body)) })),
    listWarnings: answer(async req => {
        const { warnings: data, pagination } = await moderation.listWarnings(req.user, req.query);
        return { data, pagination };
    }),
    markWarningSeen: answer(req => moderation.markWarningSeen(req.user, req.params.id))
};
