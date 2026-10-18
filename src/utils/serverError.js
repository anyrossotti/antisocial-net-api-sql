const serverError = (res, error) => {
  console.error('Error no controlado en la solicitud:', error);
  return res.status(500).json({ error: 'Error interno del servidor' });
};

module.exports = { serverError };
