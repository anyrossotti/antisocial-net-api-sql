const Joi = require('joi');

const createCommentSchema = Joi.object({
  contenido: Joi.string().trim().min(1).required(),
  userId: Joi.number().integer().positive().required(),
});

const updateCommentSchema = Joi.object({
  contenido: Joi.string().trim().min(1).required()
});

module.exports = { createCommentSchema, updateCommentSchema };
