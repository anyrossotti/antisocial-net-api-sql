function validateParams(schema) {
  return (req, res, next) => {
    const { error } = schema.validate(req.params, { abortEarly: false });

    if (error) {
      return res.status(400).json({
        error: error.details.map(detail => detail.message),
      });
    }

    next();
  };
}

module.exports = validateParams;
