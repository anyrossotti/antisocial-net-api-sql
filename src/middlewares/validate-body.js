const messages = require('../schemas/messages');

function validateBody(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, { abortEarly: false, messages });

    if (error) {
      return res.status(400).json({
        error: error.details.map(detail => detail.message),
      });
    }

    req.body = value;
    return next();
  };
}

module.exports = validateBody;