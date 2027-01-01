const express = require('express');

const { allow, allowGuests } = require('../../config/auth');
const { learnController: controller } = require('../../controllers');

const router = express.Router();
const loggedIn = allow();

router.get('/articles', allowGuests, controller.listArticles);
router.get('/articles/:slug', allowGuests, controller.getArticle);
router.put('/articles/:slug/read', loggedIn, controller.saveRead);
router.get('/roadmaps', allowGuests, controller.listRoadmaps);
router.get('/roadmaps/:slug', allowGuests, controller.getRoadmap);
router.put('/roadmaps/:slug/steps/:id/known', loggedIn, controller.saveKnown);

module.exports = router;
