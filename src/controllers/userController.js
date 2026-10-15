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
        error: 'Datos de usuario inválidos',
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

    // Validamos que el usuario exista
    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    // Buscamos todos los posts del usuario con sus relaciones
    const posts = await Post.findAll({
      where: { userId: id },
      include: [
        {
          model: Post_Images,
          as: 'imagenes'
        },
        {
          model: Tag,
          through: { attributes: [] }
        },
        {
          model: Comment,
          include: [{ model: User, attributes: ['nickName'] }]
        }
      ],
      order: [['fechaPublicacion', 'DESC']]
    });

    // Filtramos los comentarios en memoria usando el atributo virtual esVisible
    const postsConComentariosVisibles = posts.map(post => {
      const postPlain = post.get({ plain: true });
      if (postPlain.Comments) {
        postPlain.Comments = postPlain.Comments.filter(c => c.esVisible);
      }
      return postPlain;
    });

    return res.status(200).json({
      message: 'Publicaciones obtenidas exitosamente',
      data: postsConComentariosVisibles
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
      include: [{ model: User, as: 'followers', attributes: ['id', 'nickName'], through: { attributes: [] } }]
    });
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

    return res.status(200).json({ data: user.followers });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor', details: error.message });
  }
};

const getFollowing = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id, {
      include: [{ model: User, as: 'following', attributes: ['id', 'nickName'], through: { attributes: [] } }]
    });
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

    return res.status(200).json({ data: user.following });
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
      return res.status(404).json({ error: 'Usuario origen o destino no encontrado' });
    }

    const existingFollow = await Follow.findOne({
      where: { followerId: user.id, followedId: targetUser.id }
    });
    if (existingFollow) {
      return res.status(400).json({ error: 'El usuario ya sigue a este usuario' });
    }

    await user.addFollowing(targetUser);
    return res.status(201).json({
      message: 'Usuario seguido correctamente',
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
      return res.status(404).json({ error: 'Usuario origen o destino no encontrado' });
    }

    const removed = await user.removeFollowing(targetUser);
    if (!removed) {
      return res.status(404).json({ error: 'La relación de seguimiento no existe' });
    }

    return res.status(200).json({ message: 'Se dejó de seguir al usuario correctamente' });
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
      include: [{ model: Post_Images, as: 'imagenes', attributes: ['url'] }]
    });
    await user.destroy();
    await Promise.all(posts.flatMap(post => post.imagenes.map(image => removeLocalUpload(image.url))));
    return res.status(200).json({ message: 'Usuario eliminado correctamente' });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor', details: error.message });
  }
};


module.exports = {
  createUser, getUserById, getUserPosts, getUsers, updateUser, deleteUser,
  getFollowers, getFollowing, followUser, unfollowUser
};