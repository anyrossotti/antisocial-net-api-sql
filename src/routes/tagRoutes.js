const express = require('express');
const router = express.Router();
const controllers = require('../controllers');
const validateBody = require('../middlewares/validate-body');
const validateParams = require('../middlewares/validate-params');
const tagSchemas = require('../schemas/tag.schema');
const userSchemas = require('../schemas/user.schema');

router.post('/', validateBody(tagSchemas.createTagSchema), controllers.tagController.createTag);
router.get('/', controllers.tagController.getTags);
router.get('/:id', validateParams(userSchemas.userIdSchema), controllers.tagController.getTagById);
router.get('/:tagId/posts', validateParams(tagSchemas.tagIdSchema), controllers.tagController.getPostsByTag);
router.put('/:id', validateParams(userSchemas.userIdSchema), validateBody(tagSchemas.updateTagSchema), controllers.tagController.updateTag);
router.delete('/:id', validateParams(userSchemas.userIdSchema), controllers.tagController.deleteTag);

module.exports = router;
