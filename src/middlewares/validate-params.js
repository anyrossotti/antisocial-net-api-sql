const messages = require('../schemas/messages');

function validateParams(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.params, { abortEarly: false, messages });

    if (error) {
      return res.status(400).json({
        error: error.details.map(detail => detail.message),
      });
    }

    req.params = value;
    return next();
  };
}

module.exports = validateParams;
