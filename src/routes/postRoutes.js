const express = require('express');
const router = express.Router();
const controllers = require('../controllers');

const middlewares = require('../middlewares');
/*const validateBody = require('../middlewares/validate-body');
const validateParams = require('../middlewares/validate-params');
const uploadImage = require('../middlewares/upload-image');*/

const schemas = require('../schemas');
/*const postSchemas = require('../schemas/post.schema');
const tagSchemas = require('../schemas/tag.schema');
const commentSchemas = require('../schemas/comment.schema');
const userSchemas = require('../schemas/user.schema');*/

router.get('/', controllers.postController.getPosts);
router.get('/:id', middlewares.validateParams(schemas.postIdSchema), controllers.postController.getPostById);
router.put('/:id', middlewares.validateParams(schemas.postIdSchema), middlewares.validateBody(schemas.updatePostSchema), controllers.postController.updatePost);
router.delete('/:id', middlewares.validateParams(schemas.postIdSchema), controllers.postController.deletePost);

router.post('/:postId/tags', middlewares.validateParams(schemas.postParamSchema), middlewares.validateBody(schemas.addTagSchema), controllers.postController.addTagToPost);
router.delete('/:postId/tags/:tagId', middlewares.validateParams(schemas.postTagParamsSchema), controllers.postController.removeTagFromPost);

router.post('/:postId/imagenes', middlewares.validateParams(schemas.postParamSchema), middlewares.validateBody(schemas.addPostImageSchema), controllers.postController.addImage);
router.post('/:postId/imagenes/archivo', middlewares.validateParams(schemas.postParamSchema), middlewares.uploadImage, controllers.postController.uploadImage);
router.get('/imagenes/:imageId', middlewares.validateParams(schemas.postImageParamsSchema), controllers.postController.getImageById);
router.delete('/imagenes/:imageId', middlewares.validateParams(schemas.postImageParamsSchema), controllers.postController.removeImage);

router.post('/:postId/comentarios', middlewares.validateParams(schemas.postParamSchema), middlewares.validateBody(schemas.createCommentSchema), controllers.commentController.createComment);
router.get('/:postId/comentarios', middlewares.validateParams(schemas.postParamSchema), controllers.commentController.getPostComments);
router.get('/comentarios/:id', middlewares.validateParams(schemas.userIdSchema), controllers.commentController.getCommentById);
router.put('/comentarios/:id', middlewares.validateParams(schemas.userIdSchema), middlewares.validateBody(schemas.updateCommentSchema), controllers.commentController.updateComment);
router.delete('/comentarios/:id', middlewares.validateParams(schemas.userIdSchema), controllers.commentController.deleteComment);

module.exports = router;
