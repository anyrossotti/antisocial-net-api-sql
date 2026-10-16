const { User, Post, Post_Images, Tag, Comment, Follow } = require('../models');
const { removeLocalUpload } = require('../config/imageStorage');

const createUser = async (req, res) => {
  try {
    const { nickName } = req.body;

    if (!nickName) {
      return res.status(400).json({ error: 'El nickName es obligatorio' });
    }

    const newUser = await User.create({ nickName });

    return res.status(201).json({
      message: 'Usuario creado exitosamente',
      data: newUser
    });
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ error: 'El nickName ya está en uso' });
    }
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({
        error: 'Datos del usuario inválidos',
        details: error.errors.map(({ message }) => message)
      });
    }

    return res.status(500).json({
      error: 'Error interno del servidor',
      details: error.message
    });
  }
};

const getUserById = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    return res.status(200).json({ data: user });
  } catch (error) {
    return res.status(500).json({
      error: 'Error interno del servidor',
      details: error.message
    });
  }
};

//TRaer los Posts del User
const getUserPosts = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    const posts = await Post.findAll({
      where: { userId: id },
      include: [
        {
          model: Post_Images,
          as: 'images'
        },
        {
          model: Tag,
          as: 'tags',
          through: { attributes: [] }
        },
        {
          model: Comment,
          as: 'comments',
          include: [{ model: User, as: 'user', attributes: ['nickName'] }]
        }
      ],
      order: [['publishedAt', 'DESC']]
    });

    const postsWithVisibleComments = posts.map(post => {
      const postPlain = post.get({ plain: true });
      if (postPlain.comments) {
        postPlain.comments = postPlain.comments.filter(comment => comment.isVisible);
      }
      return postPlain;
    });

    return res.status(200).json({
      message: 'Publicaciones obtenidas exitosamente',
      data: postsWithVisibleComments
    });

  } catch (error) {
    return res.status(500).json({
      error: 'Error interno del servidor',
      details: error.message
    });
  }
};

const getFollowers = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id, {
      attributes: ['id']
    });
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

    const { page, limit } = req.query;
    const { count, rows } = await Follow.findAndCountAll({
      where: { followedId: user.id },
      include: [{
        model: User,
        as: 'follower',
        attributes: ['id', 'nickName']
      }],
      order: [['followerId', 'ASC']],
      limit,
      offset: (page - 1) * limit,
      distinct: true
    });

    return res.status(200).json({
      data: rows.map(({ follower }) => follower),
      pagination: { page, limit, total: count, totalPages: Math.ceil(count / limit) }
    });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor', details: error.message });
  }
};

const getFollowing = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id, {
      attributes: ['id']
    });
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

    const { page, limit } = req.query;
    const { count, rows } = await Follow.findAndCountAll({
      where: { followerId: user.id },
      include: [{
        model: User,
        as: 'followed',
        attributes: ['id', 'nickName']
      }],
      order: [['followedId', 'ASC']],
      limit,
      offset: (page - 1) * limit,
      distinct: true
    });

    return res.status(200).json({
      data: rows.map(({ followed }) => followed),
      pagination: { page, limit, total: count, totalPages: Math.ceil(count / limit) }
    });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor', details: error.message });
  }
};

const followUser = async (req, res) => {
  try {
    const { id, targetUserId } = req.params;
    if (id === targetUserId) {
      return res.status(400).json({ error: 'Un usuario no puede seguirse a sí mismo' });
    }

    const [user, targetUser] = await Promise.all([
      User.findByPk(id),
      User.findByPk(targetUserId)
    ]);
    if (!user || !targetUser) {
      return res.status(404).json({ error: 'Usuario de origen o destino no encontrado' });
    }

    await Follow.create({
      followerId: user.id,
      followedId: targetUser.id
    });
    return res.status(201).json({
      message: 'Usuario seguido exitosamente',
      data: { followerId: user.id, followedId: targetUser.id }
    });
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ error: 'El usuario ya sigue a este usuario' });
    }
    return res.status(500).json({ error: 'Error interno del servidor', details: error.message });
  }
};

const unfollowUser = async (req, res) => {
  try {
    const { id, targetUserId } = req.params;
    const [user, targetUser] = await Promise.all([
      User.findByPk(id),
      User.findByPk(targetUserId)
    ]);
    if (!user || !targetUser) {
      return res.status(404).json({ error: 'Usuario de origen o destino no encontrado' });
    }

    const removed = await user.removeFollowing(targetUser);
    if (!removed) {
      return res.status(404).json({ error: 'Relación de seguimiento no encontrada' });
    }

    return res.status(200).json({ message: 'Se dejó de seguir al usuario exitosamente' });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor', details: error.message });
  }
};

//Traer todos los usuarios
const getUsers = async (req, res) => {
  try {
    const users = await User.findAll();
    return res.status(200).json({ data: users });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor', details: error.message });
  }
};

// Editar Usuario (nickName)
const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { nickName } = req.body;

    if (!nickName) {
      return res.status(400).json({ error: 'El nickName es obligatorio' });
    }

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    // Verificar que el nuevo nickName no pertenezca a otro usuario
    const existingUser = await User.findOne({ where: { nickName } });
    if (existingUser && existingUser.id !== parseInt(id)) {
      return res.status(400).json({ error: 'El nickName ya está en uso' });
    }

    user.nickName = nickName;
    await user.save();

    return res.status(200).json({
      message: 'Usuario actualizado exitosamente',
      data: user
    });
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ error: 'El nickName ya está en uso' });
    }
    return res.status(500).json({ error: 'Error interno del servidor', details: error.message });
  }
};


//Borrar usuario
const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findByPk(id);

    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

    const posts = await Post.findAll({
      where: { userId: id },
      include: [{ model: Post_Images, as: 'images', attributes: ['url'] }]
    });
    await user.destroy();
    await Promise.all(posts.flatMap(post => post.images.map(image => removeLocalUpload(image.url))));
    return res.status(200).json({ message: 'Usuario eliminado exitosamente' });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor', details: error.message });
  }
};


module.exports = {
  createUser, getUserById, getUserPosts, getUsers, updateUser, deleteUser,
  getFollowers, getFollowing, followUser, unfollowUser
};