'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Follow extends Model {}

  Follow.init({
    followerId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true
    },
    followedId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      validate: {
        differentUsers() {
          if (this.followerId === this.followedId) {
            throw new Error('Un usuario no puede seguirse a sí mismo');
          }
        }
      }
    }
  }, {
    sequelize,
    modelName: 'Follow',
    timestamps: false
  });

  return Follow;
};
