const Joi = require('joi');

const createCommentSchema = Joi.object({
  content: Joi.string().trim().min(1).required(),
  userId: Joi.number().integer().positive().required(),
});

const updateCommentSchema = Joi.object({
  content: Joi.string().trim().min(1).required()
});

const commentIdSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});

module.exports = { createCommentSchema, updateCommentSchema, commentIdSchema };