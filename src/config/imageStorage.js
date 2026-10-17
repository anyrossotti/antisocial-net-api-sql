'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { deleteImage: deleteCloudinaryImage } = require('./cloudinary');

const uploadDirectory = path.resolve(__dirname, '../../uploads');
const supportedImageTypes = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp']);

fs.mkdirSync(uploadDirectory, { recursive: true });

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
    await deleteCloudinaryImage(image.publicId);
    return;
  }

  await removeLocalUpload(image.url);
};

module.exports = {
  uploadDirectory,
  supportedImageTypes,
  isSupportedImage,
  removeLocalUpload,
  removeStoredImage
};
