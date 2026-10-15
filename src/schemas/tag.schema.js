const Joi = require('joi');

const createTagSchema = Joi.object({
  nombre: Joi.string().trim().min(1).required(),
});

const postTagParamsSchema = Joi.object({
  postId: Joi.number().integer().positive().required(),
  tagId: Joi.number().integer().positive().required(),
});

module.exports = {
  createTagSchema,
  postTagParamsSchema,
  updateTagSchema: createTagSchema,
  addTagSchema: createTagSchema,
  tagIdSchema: Joi.object({
    tagId: Joi.number().integer().positive().required()
  })
};
