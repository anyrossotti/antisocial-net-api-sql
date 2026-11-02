const express = require('express');
const router = express.Router();
const controllers = require('../controllers');
const middlewares = require('../middlewares');
const schemas = require('../schemas');
const models = require('../models');

const userExists = middlewares.validateExists(models.User, 'id', 'user', 'Usuario no encontrado');
const targetUserExists = middlewares.validateExists(models.User, 'targetUserId', 'targetUser', 'Usuario no encontrado');

router.post('/', middlewares.validateBody(schemas.createUserSchema), controllers.userController.createUser);
router.get('/', controllers.userController.getUsers);
router.get('/:id', middlewares.validateParams(schemas.userIdSchema), userExists, controllers.userController.getUserById);
router.put('/:id', middlewares.validateParams(schemas.userIdSchema), userExists, middlewares.validateBody(schemas.updateUserSchema), controllers.userController.updateUser);
router.delete('/:id', middlewares.validateParams(schemas.userIdSchema), userExists, controllers.userController.deleteUser);

router.post('/:id/posts', middlewares.validateParams(schemas.userIdSchema), userExists, middlewares.validateBody(schemas.createPostSchema), controllers.postController.createPost);
router.get('/:id/posts', middlewares.validateParams(schemas.userIdSchema), userExists, controllers.userController.getUserPosts);

router.get('/:id/followers', middlewares.validateParams(schemas.userIdSchema), userExists, middlewares.validateQuery(schemas.paginationSchema), controllers.userController.getFollowers);
router.get('/:id/following', middlewares.validateParams(schemas.userIdSchema), userExists, middlewares.validateQuery(schemas.paginationSchema), controllers.userController.getFollowing);
router.post('/:id/following/:targetUserId', middlewares.validateParams(schemas.followedUserParamsSchema), userExists, targetUserExists, controllers.userController.followUser);
router.delete('/:id/following/:targetUserId', middlewares.validateParams(schemas.followedUserParamsSchema), userExists, targetUserExists, controllers.userController.unfollowUser);

module.exports = router;