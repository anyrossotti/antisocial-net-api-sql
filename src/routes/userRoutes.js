const express = require('express');
const router = express.Router();
const controllers = require('../controllers');
const validateBody = require('../middlewares/validate-body');
const validateParams = require('../middlewares/validate-params');
const userSchemas = require('../schemas/user.schema');
const postSchemas = require('../schemas/post.schema');

router.post('/', validateBody(userSchemas.createUserSchema), controllers.userController.createUser);
router.get('/', controllers.userController.getUsers);
router.get('/:id', validateParams(userSchemas.userIdSchema), controllers.userController.getUserById);
router.put('/:id', validateParams(userSchemas.userIdSchema), validateBody(userSchemas.updateUserSchema), controllers.userController.updateUser);
router.delete('/:id', validateParams(userSchemas.userIdSchema), controllers.userController.deleteUser);

router.post('/:id/posts', validateParams(userSchemas.userIdSchema), validateBody(postSchemas.createPostSchema), controllers.postController.createPost);
router.get('/:id/posts', validateParams(userSchemas.userIdSchema), controllers.userController.getUserPosts);

router.get('/:id/followers', validateParams(userSchemas.userIdSchema), controllers.userController.getFollowers);
router.get('/:id/following', validateParams(userSchemas.userIdSchema), controllers.userController.getFollowing);
router.post('/:id/following/:targetUserId', validateParams(userSchemas.followedUserParamsSchema), controllers.userController.followUser);
router.delete('/:id/following/:targetUserId', validateParams(userSchemas.followedUserParamsSchema), controllers.userController.unfollowUser);

module.exports = router;
