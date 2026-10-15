'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(models) {
      this.hasMany(models.Post, {
        as: 'posts',
        foreignKey: { name: 'userId', allowNull: false },
        onDelete: 'CASCADE'
      });
      this.hasMany(models.Comment, {
        as: 'comments',
        foreignKey: { name: 'userId', allowNull: false },
        onDelete: 'CASCADE'
      });
      this.belongsToMany(models.User, {
        as: 'following',
        through: models.Follow,
        foreignKey: 'followerId',
        otherKey: 'followedId',
        onDelete: 'CASCADE'
      });
      this.belongsToMany(models.User, {
        as: 'followers',
        through: models.Follow,
        foreignKey: 'followedId',
        otherKey: 'followerId',
        onDelete: 'CASCADE'
      });
    }
  }

  User.init({
    nickName: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    }
  }, {
    sequelize,
    modelName: 'User'
  });

  return User;
};