const Joi = require('joi');

const imageUrl = Joi.string().uri({ scheme: ['http', 'https'] }).max(255);

const createPostSchema = Joi.object({
  description: Joi.string().trim().min(1).required(),
  images: Joi.array().items(imageUrl).optional(),
  tags: Joi.array().items(Joi.string().trim().min(1).max(255)).optional()
});

const postIdSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});

const postParamSchema = Joi.object({
  postId: Joi.number().integer().positive().required(),
});

const addPostImageSchema = Joi.object({
  url: imageUrl.required(),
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
