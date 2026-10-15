const { User, Post, Comment } = require('../models');

const createComment = async (req, res) => {
  try {
    const { postId } = req.params;
    // Como no tenemos un login real (autenticación), pedimos el userId de quien comenta en el body
    const { userId, contenido } = req.body;

    if (!contenido) return res.status(400).json({ error: 'El contenido del comentario es obligatorio' });
    if (!userId) return res.status(400).json({ error: 'El ID del usuario es obligatorio' });

    // Validamos que el post y el usuario existan
    const post = await Post.findByPk(postId);
    if (!post) return res.status(404).json({ error: 'Publicación no encontrada' });

    const user = await User.findByPk(userId);
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

    // Creamos el comentario
    const nuevoComentario = await Comment.create({
      contenido,
      postId,
      userId,
      fecha: new Date()
    });

    return res.status(201).json({
      message: 'Comentario publicado',
      data: nuevoComentario
    });

  } catch (error) {
    return res.status(500).json({ error: 'Error interno', details: error.message });
  }
};

const getCommentById = async (req, res) => {
  try {
    const comment = await Comment.findByPk(req.params.id, {
      include: [{ model: User, attributes: ['id', 'nickName'] }]
    });
    if (!comment || !comment.esVisible) {
      return res.status(404).json({ error: 'Comentario no encontrado' });
    }

    return res.status(200).json({ data: comment });
  } catch (error) {
    return res.status(500).json({
      error: 'Error interno del servidor',
      details: error.message
    });
  }
};



// Obtener comentarios visibles de una publicación
const getPostComments = async (req, res) => {
  try {
    const { postId } = req.params;

    // 1. Validamos que el post exista
    const post = await Post.findByPk(postId);
    if (!post) {
      return res.status(404).json({ error: 'Publicación no encontrada' });
    }

    // 2. Traemos todos los comentarios asociados a la publicación
    const comments = await Comment.findAll({
      where: { postId },
      include: [
        { model: User, attributes: ['id', 'nickName'] }
      ],
      order: [['fecha', 'DESC']]
    });

    // 3. Filtraciones mediante el atributo virtual esVisible
    const comentariosVisibles = comments.filter(comment => comment.esVisible);

    return res.status(200).json({
      message: 'Comentarios obtenidos exitosamente',
      data: comentariosVisibles
    });

  } catch (error) {
    return res.status(500).json({
      error: 'Error interno del servidor',
      details: error.message
    });
  }
};


// Editar comentario
const updateComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { contenido } = req.body;

    const comment = await Comment.findByPk(id);
    if (!comment) {
      return res.status(404).json({ error: 'Comentario no encontrado' });
    }

    comment.contenido = contenido;
    await comment.save();

    return res.status(200).json({
      message: 'Comentario actualizado exitosamente',
      data: comment
    });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor', details: error.message });
  }
};

// Eliminar COmentario
const deleteComment = async (req, res) => {
  try {
    const { id } = req.params;

    const comment = await Comment.findByPk(id);
    if (!comment) {
      return res.status(404).json({ error: 'Comentario no encontrado' });
    }

    await comment.destroy();
    return res.status(200).json({ message: 'Comentario eliminado correctamente' });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor', details: error.message });
  }
};


module.exports = {
  createComment, getCommentById, getPostComments, deleteComment, updateComment
};