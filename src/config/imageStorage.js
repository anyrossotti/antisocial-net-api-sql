'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const projectRoot = path.resolve(__dirname, '../..');
const uploadDirectory = path.resolve(projectRoot, process.env.UPLOAD_DIRECTORY || 'uploads');
const supportedImageTypes = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp']);
const imageExtensions = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/gif': '.gif',
  'image/webp': '.webp'
};

fs.mkdirSync(uploadDirectory, { recursive: true });

const getImageStorageMode = () => process.env.IMAGE_STORAGE || 'local';

const validateImageStorageConfig = () => {
  const mode = getImageStorageMode();
  if (!['local', 'cloudinary'].includes(mode)) {
    throw new Error('IMAGE_STORAGE debe ser "local" o "cloudinary"');
  }

  if (mode === 'cloudinary') {
    const missingVariables = [
      'CLOUDINARY_CLOUD_NAME',
      'CLOUDINARY_API_KEY',
      'CLOUDINARY_API_SECRET'
    ].filter(variable => !process.env[variable]);

    if (missingVariables.length) {
      throw new Error(
        `Faltan credenciales de Cloudinary para IMAGE_STORAGE=cloudinary: ${missingVariables.join(', ')}`
      );
    }
  }

  return mode;
};

const getCloudinary = () => require('./cloudinary');

const isSupportedImage = (buffer, mimetype) => {
  if (!Buffer.isBuffer(buffer)) {
    return false;
  }

  if (mimetype === 'image/jpeg') {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimetype === 'image/png') {
    return buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  }
  if (mimetype === 'image/gif') {
    const signature = buffer.subarray(0, 6).toString('ascii');
    return signature === 'GIF87a' || signature === 'GIF89a';
  }
  if (mimetype === 'image/webp') {
    return buffer.length >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP';
  }

  return false;
};

const saveImage = async (buffer, mimetype) => {
  const mode = validateImageStorageConfig();
  if (!isSupportedImage(buffer, mimetype)) {
    throw new Error('El contenido del archivo no coincide con una imagen JPEG, PNG, GIF o WebP válida');
  }

  if (mode === 'cloudinary') {
    return getCloudinary().uploadImage(buffer);
  }

  const filename = `${crypto.randomUUID()}${imageExtensions[mimetype]}`;
  await fs.promises.writeFile(path.join(uploadDirectory, filename), buffer);
  return {
    url: `/uploads/${filename}`,
    publicId: null
  };
};

const removeLocalUpload = async url => {
  if (typeof url !== 'string' || !url.startsWith('/uploads/')) {
    return;
  }

  const filename = url.slice('/uploads/'.length);
  if (!filename || path.basename(filename) !== filename) {
    throw new Error('La ruta de la imagen cargada no es válida');
  }

  await fs.promises.rm(path.join(uploadDirectory, filename), { force: true });
};

const removeStoredImage = async image => {
  if (image.publicId) {
    await getCloudinary().deleteImage(image.publicId);
    return;
  }

  await removeLocalUpload(image.url);
};

module.exports = {
  uploadDirectory,
  supportedImageTypes,
  isSupportedImage,
  saveImage,
  removeLocalUpload,
  removeStoredImage,
  validateImageStorageConfig
};
