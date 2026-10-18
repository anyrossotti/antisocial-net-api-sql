const { User, Post, Comment } = require('../models');
const { serverError } = require('../utils/serverError');

const createComment = async (req, res) => {
  try {
    const { postId } = req.params;
    // Como no tenemos un login real (autenticación), pedimos el userId de quien comenta en el body
    const { userId, content } = req.body;

    if (!content) return res.status(400).json({ error: 'El contenido del comentario es obligatorio' });
    if (!userId) return res.status(400).json({ error: 'El ID del usuario es obligatorio' });

    // Validamos que el post y el usuario existan
    const post = await Post.findByPk(postId);
    if (!post) return res.status(404).json({ error: 'Publicación no encontrada' });

    const user = await User.findByPk(userId);
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

    // Creamos el comentario
    const newComment = await Comment.create({
      content,
      postId,
      userId
    });

    return res.status(201).json({
      message: 'Comentario creado exitosamente',
      data: newComment
    });

  } catch (error) {
    return serverError(res, error);
  }
};

const getCommentById = async (req, res) => {
  try {
    const comment = await Comment.findByPk(req.params.id, {
      include: [{ model: User, as: 'user', attributes: ['id', 'nickName'] }]
    });
    if (!comment || !comment.isVisible) {
      return res.status(404).json({ error: 'Comentario no encontrado' });
    }

    return res.status(200).json({ data: comment });
  } catch (error) {
    return serverError(res, error);
  }
};



const getPostComments = async (req, res) => {
  try {
    const { postId } = req.params;

    const post = await Post.findByPk(postId);
    if (!post) {
      return res.status(404).json({ error: 'Publicación no encontrada' });
    }

    const comments = await Comment.findAll({
      where: { postId },
      include: [
        { model: User, as: 'user', attributes: ['id', 'nickName'] }
      ],
      order: [['createdAt', 'DESC']]
    });

    const visibleComments = comments.filter(comment => comment.isVisible);

    return res.status(200).json({
      message: 'Comentarios obtenidos exitosamente',
      data: visibleComments
    });

  } catch (error) {
    return serverError(res, error);
  }
};


const updateComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;

    const comment = await Comment.findByPk(id);
    if (!comment || !comment.isVisible) {
      return res.status(404).json({ error: 'Comentario no encontrado' });
    }

    comment.content = content;
    await comment.save();

    return res.status(200).json({
      message: 'Comentario actualizado exitosamente',
      data: comment
    });
  } catch (error) {
    return serverError(res, error);
  }
};

const deleteComment = async (req, res) => {
  try {
    const { id } = req.params;

    const comment = await Comment.findByPk(id);
    if (!comment) {
      return res.status(404).json({ error: 'Comentario no encontrado' });
    }

    await comment.destroy();
    return res.status(200).json({ message: 'Comentario eliminado exitosamente' });
  } catch (error) {
    return serverError(res, error);
  }
};


module.exports = {
  createComment, getCommentById, getPostComments, deleteComment, updateComment
};