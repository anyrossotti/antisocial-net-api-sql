'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Post_Images extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
       this.belongsTo(models.Post, {
         foreignKey: { name: 'postId', allowNull: false },
         onDelete: 'CASCADE'
       });
    }
  }
  Post_Images.init({
    url: { type: DataTypes.STRING(255), allowNull: false },
    publicId: { type: DataTypes.STRING(255), allowNull: true }
  }, {
    sequelize,
    modelName: 'Post_Images',
    timestamps: false
  });
  return Post_Images;
};