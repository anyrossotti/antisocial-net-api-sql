const Joi = require('joi');

const createUserSchema = Joi.object({
  nickName: Joi.string().trim().min(1).required(),
});

const updateUserSchema = Joi.object({
  nickName: Joi.string().trim().min(1).required(),
});

const userIdSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});

const followedUserParamsSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
  targetUserId: Joi.number().integer().positive().required(),
});

module.exports = {
  createUserSchema,
  updateUserSchema,
  userIdSchema,
  followedUserParamsSchema
};
