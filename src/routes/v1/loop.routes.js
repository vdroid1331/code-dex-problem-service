const express = require('express');

const controller = require('../../controllers/loop.controller');

const router = express.Router();

// The same for everyone, also for guests
router.get('/', controller.list);
router.get('/companies', controller.listCompanies);
router.get('/:slug', controller.get);

module.exports = router;
