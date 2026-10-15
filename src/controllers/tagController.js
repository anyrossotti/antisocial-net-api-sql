const { Tag, Post, Post_Images, User } = require('../models');

const createTag = async (req, res) => {
  try {
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'El nombre de la etiqueta es obligatorio' });
    }

    const [tag, created] = await Tag.findOrCreate({
      where: { name: name.trim().toLowerCase() }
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

const getTags = async (req, res) => {
  try {
    const tags = await Tag.findAll();
    return res.status(200).json({ data: tags });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor', details: error.message });
  }
};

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

const getPostsByTag = async (req, res) => {
  try {
    const { tagId } = req.params;

    const tag = await Tag.findByPk(tagId, {
      include: [
        {
          model: Post,
          as: 'posts',
          through: { attributes: [] }, // Oculta la tabla intermedia
          include: [
            { model: User, as: 'user', attributes: ['id', 'nickName'] },
            { model: Post_Images, as: 'images' }
          ]
        }
      ]
    });

    if (!tag) {
      return res.status(404).json({ error: 'Etiqueta no encontrada' });
    }

    return res.status(200).json({
      message: `Publicaciones de la etiqueta '${tag.name}'`,
      data: tag.posts
    });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor', details: error.message });
  }
};


const updateTag = async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;
    const normalizedName = name.trim().toLowerCase();

    const tag = await Tag.findByPk(id);
    if (!tag) {
      return res.status(404).json({ error: 'Etiqueta no encontrada' });
    }

    const existingTag = await Tag.findOne({ where: { name: normalizedName } });
    if (existingTag && existingTag.id !== tag.id) {
      return res.status(400).json({ error: 'La etiqueta ya existe' });
    }

    tag.name = normalizedName;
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
        error: 'Datos de la etiqueta inválidos',
        details: error.errors.map(({ message }) => message)
      });
    }
    return res.status(500).json({ error: 'Error interno del servidor', details: error.message });
  }
};

const deleteTag = async (req, res) => {
  try {
    const { id } = req.params;

    const tag = await Tag.findByPk(id);
    if (!tag) {
      return res.status(404).json({ error: 'Etiqueta no encontrada' });
    }

    await tag.destroy();
    return res.status(200).json({ message: 'Etiqueta eliminada exitosamente' });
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