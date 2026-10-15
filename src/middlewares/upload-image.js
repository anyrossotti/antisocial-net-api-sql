'use strict';

const crypto = require('node:crypto');
const path = require('node:path');
const multer = require('multer');
const { uploadDirectory, supportedImageTypes } = require('../config/imageStorage');

const extensions = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/gif': '.gif',
  'image/webp': '.webp'
};

const storage = multer.diskStorage({
  destination: uploadDirectory,
  filename: (req, file, callback) => {
    callback(null, `${crypto.randomUUID()}${extensions[file.mimetype] || path.extname(file.originalname)}`);
  }
});

module.exports = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    if (!supportedImageTypes.has(file.mimetype)) {
      const error = new Error('Solo se admiten imágenes JPEG, PNG, GIF o WebP');
      error.status = 400;
      return callback(error);
    }

    return callback(null, true);
  }
}).single('imagen');
