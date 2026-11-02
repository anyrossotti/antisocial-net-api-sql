const validateExists = (Model, param, key, message, source = 'params') => async (req, res, next) => {
  try {
    const instance = await Model.findByPk(req[source][param]);
    if (!instance) return res.status(404).json({ error: message });
    req[key] = instance;   // req.post, req.tag, req.comment, etc.
    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = validateExists;