const express = require('express');
const router = express.Router();
const controllers = require('../controllers');
const validate = require('../middlewares/validate');
const schemas = require('../middlewares/schemas');


router.post('/', validate(schemas.createTagSchema), controllers.tagController.createTag);
router.get('/', controllers.tagController.getTags);
router.get('/:tagId/posts', validate(schemas.idParamSchema, 'params'), controllers.tagController.getPostsByTag);
router.put('/:id', validate(schemas.idParamSchema, 'params'), validate(schemas.updateTagSchema), controllers.tagController.updateTag);
router.delete('/:id', validate(schemas.idParamSchema, 'params'), controllers.tagController.deleteTag);


module.exports = router;