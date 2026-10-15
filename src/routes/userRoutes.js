const express = require('express');
const router = express.Router();

const controllers = require('../controllers');

const validate = require('../middlewares/validate');
const schemas = require('../middlewares/schemas');

//Ruta base del usuario
router.post('/', validate(schemas.userSchema), controllers.userController.createUser);

//Creacion de Posts
router.post('/:id/posts', validate(schemas.idParamSchema, 'params'), validate(schemas.createPostSchema), controllers.postController.createPost);

//Ver publicaciones de un Usuario
router.get('/:id/posts', validate(schemas.idParamSchema, 'params'), controllers.userController.getUserPosts);

//Traer todos los usuarios
router.get('/', controllers.userController.getUsers);

//Traer un usuario por ID
router.get('/:id', validate(schemas.idParamSchema, 'params'), controllers.userController.getUserById);

//Actualizar/Cambiar nickName
router.put('/:id', validate(schemas.idParamSchema, 'params'), validate(schemas.userSchema), controllers.userController.updateUser);

//Borrar usuario
router.delete('/:id', validate(schemas.idParamSchema, 'params'), controllers.userController.deleteUser);

module.exports = router;