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
         foreignKey: { name: 'userId', allowNull: false },
         onDelete: 'CASCADE'
       });
       this.hasMany(models.Post_Images, {
         foreignKey: { name: 'postId', allowNull: false },
         as: 'imagenes',
         onDelete: 'CASCADE'
       });
       this.hasMany(models.Comment, {
         foreignKey: { name: 'postId', allowNull: false },
         onDelete: 'CASCADE'
       });
      this.belongsToMany(models.Tag, { through: 'Post_Tags', foreignKey: 'postId' });
    }
  }
  Post.init({
    descripcion: { type: DataTypes.TEXT, allowNull: false },
    fechaPublicacion: { type: DataTypes.DATE, defaultValue: DataTypes.NOW, allowNull: false }

  }, {
    sequelize,
    modelName: 'Post',
    timestamps: false
  });
  return Post;
};