const express = require('express');

const { allow, allowGuests } = require('../../config/auth');
const { projectController: controller } = require('../../controllers');

const router = express.Router();
const loggedIn = allow();

router.get('/projects', allowGuests, controller.list);
router.get('/projects/:slug', allowGuests, controller.get);
router.put('/projects/:slug/items/:id', loggedIn, controller.saveItem);
router.put('/projects/:slug/milestones/:id/results', loggedIn, controller.saveResults);
router.get('/projects/:slug/workspace', loggedIn, controller.getWorkspace);
router.put('/projects/:slug/workspace', loggedIn, controller.saveWorkspace);
router.delete('/projects/:slug/workspace', loggedIn, controller.deleteWorkspace);
router.put('/projects/:slug/links', loggedIn, controller.saveLinks);

module.exports = router;
