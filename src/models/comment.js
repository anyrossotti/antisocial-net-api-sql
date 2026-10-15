'use strict';
const { Model } = require('sequelize');
const { isCommentVisible } = require('../utils/commentVisibility');
const { getCommentExpirationMonths } = require('../config/commentExpiration');

module.exports = (sequelize, DataTypes) => {
  class Comment extends Model {
    static associate(models) {
      this.belongsTo(models.User, {
        as: 'user',
        foreignKey: { name: 'userId', allowNull: false },
        onDelete: 'CASCADE'
      });
      this.belongsTo(models.Post, {
        as: 'post',
        foreignKey: { name: 'postId', allowNull: false },
        onDelete: 'CASCADE'
      });
    }
  }

  Comment.init({
    content: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    isVisible: {
      type: DataTypes.VIRTUAL,
      get() {
        return isCommentVisible(this.createdAt, getCommentExpirationMonths());
      }
    }
  }, {
    sequelize,
    modelName: 'Comment'
  });

  return Comment;
};