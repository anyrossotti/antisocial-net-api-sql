'use strict';

const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const uploadImage = buffer => new Promise((resolve, reject) => {
  const stream = cloudinary.uploader.upload_stream(
    { folder: 'anti-social', resource_type: 'image' },
    (error, result) => {
      if (error) {
        return reject(error);
      }

      if (!result?.secure_url || !result.public_id) {
        return reject(new Error('Cloudinary no devolvió la URL ni el identificador de la imagen'));
      }

      return resolve({
        url: result.secure_url,
        publicId: result.public_id
      });
    }
  );

  stream.end(buffer);
});

const deleteImage = async publicId => {
  const result = await cloudinary.uploader.destroy(publicId, {
    resource_type: 'image'
  });

  if (!['ok', 'not found'].includes(result.result)) {
    throw new Error(`Cloudinary no pudo eliminar la imagen: ${result.result}`);
  }
};

module.exports = { cloudinary, uploadImage, deleteImage };
