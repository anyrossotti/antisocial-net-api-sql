const express = require('express');
const router = express.Router();
//const { postController, commentController } = require('../controllers'); DESESTRUCTURADO
const controllers = require('../controllers');
const validate = require('../middlewares/validate');
const schemas = require('../middlewares/schemas');

// Rutas de Publicaciones
router.get('/', controllers.postController.getPosts);
router.get('/:id', validate(schemas.idParamSchema, 'params'), controllers.postController.getPostById);
router.put('/:id', validate(schemas.idParamSchema, 'params'), validate(schemas.updatePostSchema), controllers.postController.updatePost);
router.delete('/:id', validate(schemas.idParamSchema, 'params'), controllers.postController.deletePost);
router.post('/:postId/tags', validate(schemas.idParamSchema, 'params'), validate(schemas.addTagSchema), controllers.postController.addTagToPost);

// Desasociar una etiqueta de una publicación
router.delete('/:postId/tags/:tagId', validate(schemas.idParamSchema, 'params'), controllers.postController.removeTagFromPost);

// Rutas de imágenes
router.post('/:postId/imagenes', validate(schemas.idParamSchema, 'params'), validate(schemas.addImageSchema), controllers.postController.addImage);
router.delete('/imagenes/:imageId', validate(schemas.idParamSchema, 'params'), controllers.postController.removeImage);

// Rutas de comentarios
router.post('/:postId/comentarios', validate(schemas.idParamSchema, 'params'), validate(schemas.createCommentSchema), controllers.commentController.createComment);
router.get('/:postId/comentarios', validate(schemas.idParamSchema, 'params'), controllers.commentController.getPostComments);
router.put('/comentarios/:id', validate(schemas.idParamSchema, 'params'), validate(schemas.updateCommentSchema), controllers.commentController.updateComment);
router.delete('/comentarios/:id', validate(schemas.idParamSchema, 'params'), controllers.commentController.deleteComment);



module.exports = router;