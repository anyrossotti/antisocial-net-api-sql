const Joi = require('joi');

const createPostSchema = Joi.object({
  description: Joi.string().trim().min(1).required(),
  images: Joi.array().items(Joi.string().uri()).optional(),
  tags: Joi.array().items(Joi.string().trim().min(1)).optional()
});

const postIdSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});

const postParamSchema = Joi.object({
  postId: Joi.number().integer().positive().required(),
});

const addPostImageSchema = Joi.object({
  url: Joi.string().uri().required(),
});

const postImageParamsSchema = Joi.object({
  imageId: Joi.number().integer().positive().required(),
});

const updatePostSchema = Joi.object({
  description: Joi.string().trim().min(1).required(),
});

module.exports = {
  createPostSchema,
  postIdSchema,
  postParamSchema,
  addPostImageSchema,
  postImageParamsSchema,
  updatePostSchema
};
