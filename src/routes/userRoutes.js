const express = require('express');
const router = express.Router();
const controllers = require('../controllers');
const middlewares = require('../middlewares');
const schemas = require('../schemas');

router.post('/', middlewares.validateBody(schemas.createUserSchema), controllers.userController.createUser);
router.get('/', controllers.userController.getUsers);
router.get('/:id', middlewares.validateParams(schemas.userIdSchema), controllers.userController.getUserById);
router.put('/:id', middlewares.validateParams(schemas.userIdSchema), middlewares.validateBody(schemas.updateUserSchema), controllers.userController.updateUser);
router.delete('/:id', middlewares.validateParams(schemas.userIdSchema), controllers.userController.deleteUser);

router.post('/:id/posts', middlewares.validateParams(schemas.userIdSchema), middlewares.validateBody(schemas.createPostSchema), controllers.postController.createPost);
router.get('/:id/posts', middlewares.validateParams(schemas.userIdSchema), controllers.userController.getUserPosts);

router.get('/:id/followers', middlewares.validateParams(schemas.userIdSchema), middlewares.validateQuery(schemas.paginationSchema), controllers.userController.getFollowers);
router.get('/:id/following', middlewares.validateParams(schemas.userIdSchema), middlewares.validateQuery(schemas.paginationSchema), controllers.userController.getFollowing);
router.post('/:id/following/:targetUserId', middlewares.validateParams(schemas.followedUserParamsSchema), controllers.userController.followUser);
router.delete('/:id/following/:targetUserId', middlewares.validateParams(schemas.followedUserParamsSchema), controllers.userController.unfollowUser);

module.exports = router;
