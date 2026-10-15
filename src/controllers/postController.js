//Importo los modelos que corresponden, que voy a usar
const { sequelize, User, Post, Post_Images, Tag, Comment } = require('../models');
const fs = require('node:fs/promises');
const { isSupportedImage, removeLocalUpload } = require('../config/imageStorage');

const postIncludes = () => [
  { model: User, attributes: ['id', 'nickName'] },
  { model: Post_Images, as: 'imagenes' },
  { model: Tag, through: { attributes: [] } },
  {
    model: Comment,
    include: [{ model: User, attributes: ['id', 'nickName'] }]
  }
];

const getPosts = async (req, res) => {
  try {
    const posts = await Post.findAll({
      include: postIncludes(),
      order: [['fechaPublicacion', 'DESC']]
    });

    const postsData = posts.map(post => {
      const postData = post.get({ plain: true });
      if (postData.Comments) {
        postData.Comments = postData.Comments.filter(comment => comment.esVisible);
      }
      return postData;
    });

    return res.status(200).json({ data: postsData });
  } catch (error) {
    return res.status(500).json({
      error: 'Error interno del servidor',
      details: error.message
    });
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
    if (postData.Comments) {
      postData.Comments = postData.Comments.filter(comment => comment.esVisible);
    }

    return res.status(200).json({ data: postData });
  } catch (error) {
    return res.status(500).json({
      error: 'Error interno del servidor',
      details: error.message
    });
  }
};

const getImageById = async (req, res) => {
  try {
    const image = await Post_Images.findByPk(req.params.imageId);
    if (!image) {
      return res.status(404).json({ error: 'Imagen no encontrada' });
    }

    return res.status(200).json({ data: image });
  } catch (error) {
    return res.status(500).json({
      error: 'Error interno del servidor',
      details: error.message
    });
  }
};

const createPost = async (req, res) => {
  try {
    const { id } = req.params;
    const { descripcion, imagenes, tags } = req.body;

    const postCompleto = await sequelize.transaction(async (transaction) => {
      const user = await User.findByPk(id, { transaction });
      if (!user) return null;

      const newPost = await Post.create({
        descripcion,
        fechaPublicacion: new Date(),
        userId: id
      }, { transaction });

      if (imagenes?.length) {
        await Post_Images.bulkCreate(imagenes.map(url => ({
          url,
          postId: newPost.id
        })), { transaction });
      }

      if (tags?.length) {
        const tagInstances = [];

        for (const nombreTag of tags) {
          const [tag] = await Tag.findOrCreate({
            where: { nombre: nombreTag.toLowerCase() },
            transaction
          });
          tagInstances.push(tag);
        }

        await newPost.addTags(tagInstances, { transaction });
      }

      return Post.findByPk(newPost.id, {
        include: [
          { model: Post_Images, as: 'imagenes' },
          { model: Tag, through: { attributes: [] } }
        ],
        transaction
      });
    });

    if (!postCompleto) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    return res.status(201).json({
      message: 'Publicación creada exitosamente',
      data: postCompleto
    });

  } catch (error) {
    return res.status(500).json({
      error: 'Error interno del servidor',
      details: error.message
    });
  }
};



//Agregar Imagen a un Post existente
const addImage = async (req, res) => {
  try {
    const { postId } = req.params;
    const { url } = req.body;

    if (!url) return res.status(400).json({ error: 'La URL de la imagen es obligatoria' });

    // Verificamos que el post exista
    const post = await Post.findByPk(postId);
    if (!post) return res.status(404).json({ error: 'Publicación no encontrada' });

    // Creamos la nueva imagen
    const nuevaImagen = await Post_Images.create({
      url,
      postId
    });

    return res.status(201).json({ message: 'Imagen agregada con éxito', data: nuevaImagen });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor', details: error.message });
  }
};

const uploadImage = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'El archivo de imagen es obligatorio en el campo "imagen"' });
  }

  try {
    const post = await Post.findByPk(req.params.postId);
    if (!post) {
      await fs.rm(req.file.path, { force: true });
      return res.status(404).json({ error: 'Publicación no encontrada' });
    }

    const imageBuffer = await fs.readFile(req.file.path);
    if (!isSupportedImage(imageBuffer, req.file.mimetype)) {
      await fs.rm(req.file.path, { force: true });
      return res.status(400).json({ error: 'El contenido del archivo no coincide con una imagen JPEG, PNG, GIF o WebP' });
    }

    const image = await Post_Images.create({
      url: `/uploads/${req.file.filename}`,
      postId: post.id
    });
    return res.status(201).json({ message: 'Imagen cargada correctamente', data: image });
  } catch (error) {
    await fs.rm(req.file.path, { force: true });
    return res.status(500).json({ error: 'Error interno del servidor', details: error.message });
  }
};


//Quitar Imagen
const removeImage = async (req, res) => {
  try {
    const { imageId } = req.params;

    // Buscamos la imagen directamente por su ID
    const imagen = await Post_Images.findByPk(imageId);
    if (!imagen) return res.status(404).json({ error: 'Imagen no encontrada' });

    // La eliminamos de la base de datos
    const url = imagen.url;
    await imagen.destroy();
    await removeLocalUpload(url);

    return res.status(200).json({ message: 'Imagen eliminada correctamente' });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor', details: error.message });
  }
};


//Borrar una publicacion
const deletePost = async (req, res) => {
  try {
    const { id } = req.params;

    const post = await Post.findByPk(id);
    if (!post) {
      return res.status(404).json({ error: 'Publicación no encontrada' });
    }

    const images = await Post_Images.findAll({ where: { postId: id }, attributes: ['url'] });
    // Al eliminar el post, Sequelize eliminará automáticamente las asociaciones o imágenes asociadas
    await post.destroy();
    await Promise.all(images.map(image => removeLocalUpload(image.url)));

    return res.status(200).json({ message: 'Publicación eliminada correctamente' });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor', details: error.message });
  }
};


// Actualziar publicacion
const updatePost = async (req, res) => {
  try {
    const { id } = req.params;
    const { descripcion } = req.body;

    const post = await Post.findByPk(id);
    if (!post) {
      return res.status(404).json({ error: 'Publicación no encontrada' });
    }

    post.descripcion = descripcion;
    await post.save();

    return res.status(200).json({
      message: 'Publicación actualizada exitosamente',
      data: post
    });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor', details: error.message });
  }
};

// Quitar etiqueta de un post
const removeTagFromPost = async (req, res) => {
  try {
    const { postId, tagId } = req.params;

    const post = await Post.findByPk(postId);
    if (!post) {
      return res.status(404).json({ error: 'Publicación no encontrada' });
    }

    const tag = await Tag.findByPk(tagId);
    if (!tag) {
      return res.status(404).json({ error: 'Etiqueta no encontrada' });
    }

    // Utiliza el método Mixin generado por Sequelize para desasociar en la tabla intermedia
    await post.removeTag(tag);

    return res.status(200).json({ message: 'Etiqueta removida de la publicación correctamente' });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor', details: error.message });
  }
};




//Agregar Tag a publicacion
const addTagToPost = async (req, res) => {
  try {
    const { postId } = req.params;
    const { nombre } = req.body; // Recibimos el nombre del tag

    const post = await Post.findByPk(postId);
    if (!post) return res.status(404).json({ error: 'Publicación no encontrada' });

    // NORMALIZACIÓN: Siempre a minúsculas y sin espacios extra
    const tagNombreNormalizado = nombre.trim().toLowerCase();

    // Buscamos o creamos la etiqueta
    const [tag] = await Tag.findOrCreate({ where: { nombre: tagNombreNormalizado } });

    // Asociamos
    await post.addTag(tag);

    return res.status(200).json({ message: 'Etiqueta agregada a la publicación', data: tag });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor', details: error.message });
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
