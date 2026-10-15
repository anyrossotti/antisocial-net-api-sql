const express = require('express');
const router = express.Router();
const controllers = require('../controllers');

const validateBody = require('../middlewares/validate-body');
const validateParams = require('../middlewares/validate-params');
const uploadImage = require('../middlewares/upload-image');

const postSchemas = require('../schemas/post.schema');
const tagSchemas = require('../schemas/tag.schema');
const commentSchemas = require('../schemas/comment.schema');
const userSchemas = require('../schemas/user.schema');

router.get('/', controllers.postController.getPosts);
router.get('/:id', validateParams(postSchemas.postIdSchema), controllers.postController.getPostById);
router.put('/:id', validateParams(postSchemas.postIdSchema), validateBody(postSchemas.updatePostSchema), controllers.postController.updatePost);
router.delete('/:id', validateParams(postSchemas.postIdSchema), controllers.postController.deletePost);

router.post('/:postId/tags', validateParams(postSchemas.postParamSchema), validateBody(tagSchemas.addTagSchema), controllers.postController.addTagToPost);
router.delete('/:postId/tags/:tagId', validateParams(tagSchemas.postTagParamsSchema), controllers.postController.removeTagFromPost);

router.post('/:postId/imagenes', validateParams(postSchemas.postParamSchema), validateBody(postSchemas.addPostImageSchema), controllers.postController.addImage);
router.post('/:postId/imagenes/archivo', validateParams(postSchemas.postParamSchema), uploadImage, controllers.postController.uploadImage);
router.get('/imagenes/:imageId', validateParams(postSchemas.postImageParamsSchema), controllers.postController.getImageById);
router.delete('/imagenes/:imageId', validateParams(postSchemas.postImageParamsSchema), controllers.postController.removeImage);

router.post('/:postId/comentarios', validateParams(postSchemas.postParamSchema), validateBody(commentSchemas.createCommentSchema), controllers.commentController.createComment);
router.get('/:postId/comentarios', validateParams(postSchemas.postParamSchema), controllers.commentController.getPostComments);
router.get('/comentarios/:id', validateParams(userSchemas.userIdSchema), controllers.commentController.getCommentById);
router.put('/comentarios/:id', validateParams(userSchemas.userIdSchema), validateBody(commentSchemas.updateCommentSchema), controllers.commentController.updateComment);
router.delete('/comentarios/:id', validateParams(userSchemas.userIdSchema), controllers.commentController.deleteComment);

module.exports = router;
