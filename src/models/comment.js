'use strict';
const { Model } = require('sequelize');
const { isCommentVisible } = require('../utils/commentVisibility');
const { getCommentExpirationMonths } = require('../config/commentExpiration');

module.exports = (sequelize, DataTypes) => {
  class Comment extends Model {
    static associate(models) {
      this.belongsTo(models.User, {
        foreignKey: { name: 'userId', allowNull: false },
        onDelete: 'CASCADE'
      });
      this.belongsTo(models.Post, {
        foreignKey: { name: 'postId', allowNull: false },
        onDelete: 'CASCADE'
      });
    }
  }

  Comment.init({
    contenido: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    fecha: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      allowNull: false
    },
    // ATRIBUTO VIRTUAL
    esVisible: {
      type: DataTypes.VIRTUAL,
      get() {
        return isCommentVisible(this.fecha, getCommentExpirationMonths());
      }
    }
  }, {
    sequelize,
    modelName: 'Comment'
  });

  return Comment;
};