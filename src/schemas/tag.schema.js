const Joi = require('joi');

const createTagSchema = Joi.object({
  name: Joi.string().trim().min(1).required(),
});

const postTagParamsSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
  tagId: Joi.number().integer().positive().required(),
});

module.exports = { createTagSchema, postTagParamsSchema };
