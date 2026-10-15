'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Post extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      this.belongsTo(models.User, {
        as: 'user',
        foreignKey: { name: 'userId', allowNull: false },
        onDelete: 'CASCADE'
      });
      this.hasMany(models.Post_Images, {
        foreignKey: { name: 'postId', allowNull: false },
        as: 'images',
        onDelete: 'CASCADE'
      });
      this.hasMany(models.Comment, {
        as: 'comments',
        foreignKey: { name: 'postId', allowNull: false },
        onDelete: 'CASCADE'
      });
      this.belongsToMany(models.Tag, {
        as: 'tags',
        through: 'Post_Tags',
        foreignKey: 'postId'
      });
    }
  }
  Post.init({
    description: { type: DataTypes.TEXT, allowNull: false },
    publishedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW, allowNull: false }

  }, {
    sequelize,
    modelName: 'Post',
    timestamps: false
  });
  return Post;
};