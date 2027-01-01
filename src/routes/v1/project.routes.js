const express = require('express');

const { allow, allowGuests } = require('../../config/auth');
const { projectController: controller } = require('../../controllers');

const router = express.Router();
const loggedIn = allow();

router.get('/projects', allowGuests, controller.list);
router.get('/projects/:slug', allowGuests, controller.get);
router.put('/projects/:slug/items/:id', loggedIn, controller.saveItem);
router.put('/projects/:slug/links', loggedIn, controller.saveLinks);

module.exports = router;
