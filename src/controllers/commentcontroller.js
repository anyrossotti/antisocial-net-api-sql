const { User, Comment } = require('../models');
const { serverError } = require('../utils/serverError');

const createComment = async (req, res) => {
  try {
    const { content } = req.body;

    const newComment = await Comment.create({
      content,
      postId: req.post.id,
      userId: req.commentUser.id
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
    const comments = await Comment.findAll({
      where: { postId: req.post.id },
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
    const { content } = req.body;
    const { comment } = req;
    if (!comment.isVisible) {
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
    await req.comment.destroy();
    return res.status(200).json({ message: 'Comentario eliminado exitosamente' });
  } catch (error) {
    return serverError(res, error);
  }
};


module.exports = {
  createComment, getCommentById, getPostComments, deleteComment, updateComment
};