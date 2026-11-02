'use strict';
const express = require('express');
const cors = require('cors');

const app = express(); // Inicializamos app antes de usar los middlewares

// Permitir solicitudes desde el frontend de Vite
app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));

const fs = require('fs');
const path = require('path');
const multer = require('multer');
const swaggerUi = require('swagger-ui-express');
const YAML = require('js-yaml');
const { uploadDirectory } = require('./config/imageStorage');

const swaggerDocument = YAML.load(
  fs.readFileSync(path.resolve(__dirname, '../docs/swagger.yaml'), 'utf8')
);

app.use(express.json());
app.use('/uploads', express.static(uploadDirectory, { dotfiles: 'deny', index: false }));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
app.use('/api', require('./routes'));
app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'JSON inválido' });
  }

  if (err instanceof multer.MulterError) {
    const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    const message = status === 413
      ? 'La imagen supera el límite de 5 MB'
      : 'La solicitud de carga de imagen no es válida';
    return res.status(status).json({ error: message });
  }

  if (err.status === 400) {
    return res.status(400).json({ error: err.message });
  }

  console.error('Unhandled request error:', err);
  return res.status(err.status >= 400 && err.status < 500 ? err.status : 500).json({
    error: 'Error interno del servidor'
  });
});

module.exports = app;
