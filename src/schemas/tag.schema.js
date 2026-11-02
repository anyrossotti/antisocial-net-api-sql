const Joi = require('joi');

const createTagSchema = Joi.object({
  name: Joi.string().trim().min(1).max(255).required(),
});

const postTagParamsSchema = Joi.object({
  postId: Joi.number().integer().positive().required(),
  tagId: Joi.number().integer().positive().required(),
});

const tagIdParamSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});

module.exports = {
  createTagSchema,
  postTagParamsSchema,
  tagIdParamSchema,
  updateTagSchema: createTagSchema,
  addTagSchema: createTagSchema,
  tagIdSchema: Joi.object({
    tagId: Joi.number().integer().positive().required()
  })
};