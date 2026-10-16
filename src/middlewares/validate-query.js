const messages = require('../schemas/messages');

function validateQuery(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.query, {
      abortEarly: false,
      messages
    });

    if (error) {
      return res.status(400).json({
        error: error.details.map(detail => detail.message)
      });
    }

    req.query = value;
    return next();
  };
}

module.exports = validateQuery;
