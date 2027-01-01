const express = require('express');

const { allow, allowGuests } = require('../../config/auth');
const { discussionController: controller } = require('../../controllers');

/** Posts, comments, votes and reports. */
const router = express.Router();
const loggedIn = allow();
const moderator = allow('discussion:moderate');

router.get('/posts', allowGuests, controller.listPosts);
router.post('/posts', loggedIn, controller.createPost);
// Before /:id, or it would be taken for an id
router.get('/posts/companies', controller.listCompanies);
router.get('/posts/threads/:id', allowGuests, controller.getThread);
router.get('/posts/:id', allowGuests, controller.getPost);
router.get('/posts/:id/workspace', allowGuests, controller.getWorkspace);
router.put('/posts/:id', loggedIn, controller.savePost);
router.delete('/posts/:id', loggedIn, controller.deletePost);
router.get('/posts/:id/comments', allowGuests, controller.listComments);
router.post('/posts/:id/comments', loggedIn, controller.createComment);

router.get('/comments/:id/replies', allowGuests, controller.listReplies);
router.put('/comments/:id', loggedIn, controller.saveComment);
router.delete('/comments/:id', loggedIn, controller.deleteComment);

for(const type of ['post', 'comment']) {
    router.put(`/${type}s/:id/vote`, loggedIn, controller.vote(type));
    router.post(`/${type}s/:id/reports`, loggedIn, controller.report(type));
    router.put(`/${type}s/:id/hidden`, moderator, controller.setHidden(type));
}

router.get('/my-warnings', loggedIn, controller.listWarnings);
router.put('/my-warnings/:id/seen', loggedIn, controller.markWarningSeen);

router.get('/admin/reports', moderator, controller.listReports);
router.put('/admin/reports/:id', moderator, controller.decideReport);

module.exports = router;
