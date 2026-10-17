'use strict';

const multer = require('multer');
const { supportedImageTypes } = require('../config/imageStorage');

module.exports = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    if (!supportedImageTypes.has(file.mimetype)) {
      const error = new Error('Solo se permiten imágenes JPEG, PNG, GIF o WebP');
      error.status = 400;
      return callback(error);
    }

    return callback(null, true);
  }
}).single('image');
