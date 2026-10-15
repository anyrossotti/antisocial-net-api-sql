const express = require('express');
const router = express.Router();
const controllers = require('../controllers');

const middlewares = require('../middlewares');

const schemas = require('../schemas');

router.post('/', middlewares.validateBody(schemas.createTagSchema), controllers.tagController.createTag);
router.get('/', controllers.tagController.getTags);
router.get('/:id', middlewares.validateParams(schemas.userIdSchema), controllers.tagController.getTagById);
router.get('/:tagId/posts', middlewares.validateParams(schemas.tagIdSchema), controllers.tagController.getPostsByTag);
router.put('/:id', middlewares.validateParams(schemas.userIdSchema), middlewares.validateBody(schemas.updateTagSchema), controllers.tagController.updateTag);
router.delete('/:id', middlewares.validateParams(schemas.userIdSchema), controllers.tagController.deleteTag);

module.exports = router;
