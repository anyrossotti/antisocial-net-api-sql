//Importo los modelos que corresponden, que voy a usar
const { sequelize, User, Post, Post_Images, Tag, Comment } = require('../models');
const { isSupportedImage, removeStoredImage, saveImage } = require('../config/imageStorage');
const { serverError } = require('../utils/serverError');

const postIncludes = () => [
  { model: User, as: 'user', attributes: ['id', 'nickName'] },
  { model: Post_Images, as: 'images' },
  { model: Tag, as: 'tags', through: { attributes: [] } },
  {
    model: Comment,
    as: 'comments',
    include: [{ model: User, as: 'user', attributes: ['id', 'nickName'] }]
  }
];

const getPosts = async (req, res) => {
  try {
    const posts = await Post.findAll({
      include: postIncludes(),
      order: [['publishedAt', 'DESC']]
    });

    const postsData = posts.map(post => {
      const postData = post.get({ plain: true });
      if (postData.comments) {
        postData.comments = postData.comments.filter(comment => comment.isVisible);
      }
      return postData;
    });

    return res.status(200).json({ data: postsData });
  } catch (error) {
    return serverError(res, error);
  }
};

const getPostById = async (req, res) => {
  try {
    const post = await Post.findByPk(req.params.id, {
      include: postIncludes()
    });

    if (!post) {
      return res.status(404).json({ error: 'Publicación no encontrada' });
    }

    const postData = post.get({ plain: true });
    if (postData.comments) {
      postData.comments = postData.comments.filter(comment => comment.isVisible);
    }

    return res.status(200).json({ data: postData });
  } catch (error) {
    return serverError(res, error);
  }
};

const getImageById = async (req, res) => {
  try {
    return res.status(200).json({ data: req.image });
  } catch (error) {
    return serverError(res, error);
  }
};

const createPost = async (req, res) => {
  try {
    const { id } = req.params;
    const { description, images, tags } = req.body;

    const completePost = await sequelize.transaction(async (transaction) => {
      const newPost = await Post.create({
        description,
        publishedAt: new Date(),
        userId: id
      }, { transaction });

      if (images?.length) {
        await Post_Images.bulkCreate(images.map(url => ({
          url,
          postId: newPost.id
        })), { transaction });
      }

      if (tags?.length) {
        const tagInstances = [];
        const normalizedTags = [...new Set(tags.map(tagName => tagName.trim().toLowerCase()))];

        for (const tagName of normalizedTags) {
          const [tag] = await Tag.findOrCreate({
            where: { name: tagName },
            transaction
          });
          tagInstances.push(tag);
        }

        await newPost.addTags(tagInstances, { transaction });
      }

      return Post.findByPk(newPost.id, {
        include: [
          { model: Post_Images, as: 'images' },
          { model: Tag, as: 'tags', through: { attributes: [] } }
        ],
        transaction
      });
    });

    return res.status(201).json({
      message: 'Publicación creada exitosamente',
      data: completePost
    });

  } catch (error) {
    return serverError(res, error);
  }
};



//Agregar Imagen a un Post existente
const addImage = async (req, res) => {
  try {
    const { url } = req.body;

    // Creamos la nueva imagen
    const newImage = await Post_Images.create({
      url,
      postId: req.post.id
    });

    return res.status(201).json({ message: 'Imagen agregada exitosamente', data: newImage });
  } catch (error) {
    return serverError(res, error);
  }
};

const uploadImage = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'El archivo de imagen es obligatorio en el campo "image"' });
  }

  try {
    const { post } = req;

    if (!isSupportedImage(req.file.buffer, req.file.mimetype)) {
      return res.status(400).json({ error: 'El contenido del archivo no coincide con una imagen JPEG, PNG, GIF o WebP válida' });
    }

    const uploadedImage = await saveImage(req.file.buffer, req.file.mimetype);
    let image;
    try {
      image = await Post_Images.create({
        url: uploadedImage.url,
        publicId: uploadedImage.publicId,
        postId: post.id
      });
    } catch (error) {
      await removeStoredImage(uploadedImage);
      throw error;
    }

    return res.status(201).json({ message: 'Imagen cargada exitosamente', data: image });
  } catch (error) {
    return serverError(res, error);
  }
};


//Quitar Imagen
const removeImage = async (req, res) => {
  try {
    const { image } = req;

    await removeStoredImage(image);
    await image.destroy();

    return res.status(200).json({ message: 'Imagen eliminada exitosamente' });
  } catch (error) {
    return serverError(res, error);
  }
};


//Borrar una publicacion
const deletePost = async (req, res) => {
  try {
    const { post } = req;

    const images = await Post_Images.findAll({
      where: { postId: post.id },
      attributes: ['url', 'publicId']
    });
    await Promise.all(images.map(removeStoredImage));
    // Al eliminar el post, Sequelize eliminará automáticamente las asociaciones o imágenes asociadas
    await post.destroy();

    return res.status(200).json({ message: 'Publicación eliminada exitosamente' });
  } catch (error) {
    return serverError(res, error);
  }
};


// Actualziar publicacion
const updatePost = async (req, res) => {
  try {
    const { description } = req.body;
    const { post } = req;

    post.description = description;
    await post.save();

    return res.status(200).json({
      message: 'Publicación actualizada exitosamente',
      data: post
    });
  } catch (error) {
    return serverError(res, error);
  }
};

// Quitar etiqueta de un post
const removeTagFromPost = async (req, res) => {
  try {
    const { post, tag } = req;

    // Utiliza el método Mixin generado por Sequelize para desasociar en la tabla intermedia
    await post.removeTag(tag);

    return res.status(200).json({ message: 'Etiqueta quitada de la publicación exitosamente' });
  } catch (error) {
    return serverError(res, error);
  }
};




//Agregar Tag a publicacion
const addTagToPost = async (req, res) => {
  try {
    const { name } = req.body;
    const { post } = req;

    // NORMALIZACIÓN: Siempre a minúsculas y sin espacios extra
    const normalizedName = name.trim().toLowerCase();

    // Buscamos o creamos la etiqueta
    const [tag] = await Tag.findOrCreate({ where: { name: normalizedName } });

    // Asociamos
    await post.addTag(tag);

    return res.status(201).json({ message: 'Etiqueta agregada a la publicación exitosamente', data: tag });
  } catch (error) {
    return serverError(res, error);
  }
};



module.exports = {
  getPosts,
  getPostById,
  getImageById,
  createPost,
  addImage,
  uploadImage,
  removeImage,
  deletePost,
  updatePost,
  removeTagFromPost, 
  addTagToPost
};
