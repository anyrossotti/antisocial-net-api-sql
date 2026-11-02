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

const models = require('../models');

router.get('/', controllers.postController.getPosts);
router.get('/:id', middlewares.validateParams(schemas.postIdSchema), controllers.postController.getPostById);
router.put('/:id', middlewares.validateParams(schemas.postIdSchema), middlewares.validateExists(models.Post, 'id', 'post', 'Publicación no encontrada'), middlewares.validateBody(schemas.updatePostSchema), controllers.postController.updatePost);
router.delete('/:id', middlewares.validateParams(schemas.postIdSchema), middlewares.validateExists(models.Post, 'id', 'post', 'Publicación no encontrada'), controllers.postController.deletePost);

router.post('/:postId/tags', middlewares.validateParams(schemas.postParamSchema), middlewares.validateExists(models.Post, 'postId', 'post', 'Publicación no encontrada'), middlewares.validateBody(schemas.addTagSchema), controllers.postController.addTagToPost);
router.delete('/:postId/tags/:tagId', middlewares.validateParams(schemas.postTagParamsSchema), middlewares.validateExists(models.Post, 'postId', 'post', 'Publicación no encontrada'), middlewares.validateExists(models.Tag, 'tagId', 'tag', 'Etiqueta no encontrada'), controllers.postController.removeTagFromPost);

router.post('/:postId/images', middlewares.validateParams(schemas.postParamSchema), middlewares.validateExists(models.Post, 'postId', 'post', 'Publicación no encontrada'), middlewares.validateBody(schemas.addPostImageSchema), controllers.postController.addImage);
router.post('/:postId/images/upload', middlewares.validateParams(schemas.postParamSchema), middlewares.validateExists(models.Post, 'postId', 'post', 'Publicación no encontrada'), middlewares.uploadImage, controllers.postController.uploadImage);
router.get('/images/:imageId', middlewares.validateParams(schemas.postImageParamsSchema), middlewares.validateExists(models.Post_Images, 'imageId', 'image', 'Imagen no encontrada'), controllers.postController.getImageById);
router.delete('/images/:imageId', middlewares.validateParams(schemas.postImageParamsSchema), middlewares.validateExists(models.Post_Images, 'imageId', 'image', 'Imagen no encontrada'), controllers.postController.removeImage);

router.post('/:postId/comments', middlewares.validateParams(schemas.postParamSchema), middlewares.validateExists(models.Post, 'postId', 'post', 'Publicación no encontrada'), middlewares.validateBody(schemas.createCommentSchema), middlewares.validateExists(models.User, 'userId', 'commentUser', 'Usuario no encontrado', 'body'), controllers.commentController.createComment);
router.get('/:postId/comments', middlewares.validateParams(schemas.postParamSchema), middlewares.validateExists(models.Post, 'postId', 'post', 'Publicación no encontrada'), controllers.commentController.getPostComments);
router.get('/comments/:id', middlewares.validateParams(schemas.commentIdSchema), controllers.commentController.getCommentById);
router.put('/comments/:id', middlewares.validateParams(schemas.commentIdSchema), middlewares.validateExists(models.Comment, 'id', 'comment', 'Comentario no encontrado'), middlewares.validateBody(schemas.updateCommentSchema), controllers.commentController.updateComment);
router.delete('/comments/:id', middlewares.validateParams(schemas.commentIdSchema), middlewares.validateExists(models.Comment, 'id', 'comment', 'Comentario no encontrado'), controllers.commentController.deleteComment);

module.exports = router;