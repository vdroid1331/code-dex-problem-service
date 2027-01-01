const express = require('express');

const { allow, allowGuests } = require('../../config/auth');
const { practiceController: controller } = require('../../controllers');

/** The daily problem, and what users collect: notes, bookmarks and lists. */
const router = express.Router();
const loggedIn = allow();

router.get('/daily', allowGuests, controller.getDaily);

router.get('/my-notes', loggedIn, controller.listNotes);
router.get('/my-problems/:id', loggedIn, controller.getMine);
router.put('/my-problems/:id/note', loggedIn, controller.saveNote);
router.put('/my-problems/:id/checklist', loggedIn, controller.saveChecklist);
router.put('/my-problems/:id/bookmark', loggedIn, controller.saveBookmark);

router.get('/lists', allowGuests, controller.listLists);
router.post('/lists', loggedIn, controller.createList);
router.get('/lists/:id', allowGuests, controller.getList);
router.put('/lists/:id', loggedIn, controller.saveList);
router.delete('/lists/:id', loggedIn, controller.deleteList);
router.put('/lists/:id/problems/:problemId', loggedIn, controller.addToList);
router.delete('/lists/:id/problems/:problemId', loggedIn, controller.removeFromList);
router.put('/lists/:id/curated', allow('problem:publish'), controller.setCurated);
router.put('/lists/:id/hidden', allow('discussion:moderate'), controller.setHidden);

module.exports = router;
