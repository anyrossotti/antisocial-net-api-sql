const Joi = require('joi');

const createPostSchema = Joi.object({
  description: Joi.string().trim().min(1).required(),
  userId: Joi.number().integer().positive().required(),
});

const postIdSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});

const addPostImageSchema = Joi.object({
  url: Joi.string().uri().required(),
});

const postImageParamsSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
  imageId: Joi.number().integer().positive().required(),
});

module.exports = {
  createPostSchema,
  postIdSchema,
  addPostImageSchema,
  postImageParamsSchema,
};
