const Joi = require('joi');

const createUserSchema = Joi.object({
  nickName: Joi.string().trim().min(1).max(255).required(),
});

const updateUserSchema = Joi.object({
  nickName: Joi.string().trim().min(1).max(255).required(),
});

const userIdSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});

const followedUserParamsSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
  targetUserId: Joi.number().integer().positive().required(),
});

const paginationSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20)
});

module.exports = {
  createUserSchema,
  updateUserSchema,
  userIdSchema,
  followedUserParamsSchema,
  paginationSchema
};
