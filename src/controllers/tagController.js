const { Tag, Post, Post_Images, User } = require('../models');

//Crear Etiqueta
const createTag = async (req, res) => {
  try {
    const { nombre } = req.body;

    if (!nombre) {
      return res.status(400).json({ error: 'El nombre del tag es obligatorio' });
    }

    const [tag, created] = await Tag.findOrCreate({
      where: { nombre: nombre.trim().toLowerCase() }
    });

    if (!created) {
      return res.status(400).json({ error: 'La etiqueta ya existe' });
    }

    return res.status(201).json({
      message: 'Etiqueta creada exitosamente',
      data: tag
    });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor', details: error.message });
  }
};

// Traer la lista de todas las etiqueteas
const getTags = async (req, res) => {
  try {
    const tags = await Tag.findAll();
    return res.status(200).json({ data: tags });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor', details: error.message });
  }
};

// Obtener una etiqueta por ID
const getTagById = async (req, res) => {
  try {
    const { id } = req.params;
    const tag = await Tag.findByPk(id);

    if (!tag) {
      return res.status(404).json({ error: 'Etiqueta no encontrada' });
    }

    return res.status(200).json({ data: tag });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor', details: error.message });
  }
};

// Obtener publis por etiqueta
const getPostsByTag = async (req, res) => {
  try {
    const { tagId } = req.params;

    const tag = await Tag.findByPk(tagId, {
      include: [
        {
          model: Post,
          through: { attributes: [] }, // Oculta la tabla intermedia
          include: [
            { model: User, attributes: ['id', 'nickName'] },
            { model: Post_Images, as: 'imagenes' }
          ]
        }
      ]
    });

    if (!tag) {
      return res.status(404).json({ error: 'Etiqueta no encontrada' });
    }

    return res.status(200).json({
      message: `Publicaciones para la etiqueta '${tag.nombre}'`,
      data: tag.Posts
    });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor', details: error.message });
  }
};


// Editar wtiqueta
const updateTag = async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre } = req.body;
    const nombreNormalizado = nombre.trim().toLowerCase();

    const tag = await Tag.findByPk(id);
    if (!tag) {
      return res.status(404).json({ error: 'Etiqueta no encontrada' });
    }

    const tagExistente = await Tag.findOne({ where: { nombre: nombreNormalizado } });
    if (tagExistente && tagExistente.id !== tag.id) {
      return res.status(400).json({ error: 'La etiqueta ya existe' });
    }

    tag.nombre = nombreNormalizado;
    await tag.save();

    return res.status(200).json({
      message: 'Etiqueta actualizada exitosamente',
      data: tag
    });
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ error: 'La etiqueta ya existe' });
    }
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({
        error: 'Datos de etiqueta inválidos',
        details: error.errors.map(({ message }) => message)
      });
    }
    return res.status(500).json({ error: 'Error interno del servidor', details: error.message });
  }
};

// Eliminar etiquetea
const deleteTag = async (req, res) => {
  try {
    const { id } = req.params;

    const tag = await Tag.findByPk(id);
    if (!tag) {
      return res.status(404).json({ error: 'Etiqueta no encontrada' });
    }

    await tag.destroy();
    return res.status(200).json({ message: 'Etiqueta eliminada correctamente' });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor', details: error.message });
  }
};

module.exports = {
  createTag,
  getTags,
  getTagById,
  getPostsByTag,
  deleteTag,
  updateTag
};