const express = require('express');

const { allow } = require('../../config/auth');
const { adminProblemController: controller } = require('../../controllers');
const { checkMayEdit } = require('../../utils/problemState');

const MAX_BODY = '16mb';

const router = express.Router();

// Before the body is read, so that nobody else can send large ones. Whose problem it is, and
// what may be done with it, is checked in the service
router.use(allow(), (req, res, next) => {
    checkMayEdit(req.user);
    next();
});
router.use(express.json({ limit: MAX_BODY }));

router.get('/', controller.list);
router.post('/', controller.create);
router.post('/import-questions', controller.importQuestions);
router.post('/driver-code', controller.generateCode);
router.get('/:id', controller.get);
router.put('/:id', controller.save);
router.put('/:id/status', controller.changeStatus);

router.get('/:id/tests', controller.listTests);
router.post('/:id/tests', controller.addTest);
router.post('/:id/tests/import', express.raw({ type: 'application/zip', limit: MAX_BODY }), controller.importTests);
router.get('/:id/tests/:index', controller.getTest);
router.put('/:id/tests/:index', controller.changeTest);
router.put('/:id/tests/:index/position', controller.moveTest);
router.delete('/:id/tests/:index', controller.deleteTest);

router.post('/:id/check', controller.check);
router.post('/:id/outputs', controller.generateOutputs);
router.post('/:id/tests/generate', controller.generateTests);

router.get('/:id/versions', controller.listVersions);
router.get('/:id/versions/:version', controller.getVersion);
router.post('/:id/restore', controller.restore);

module.exports = router;
