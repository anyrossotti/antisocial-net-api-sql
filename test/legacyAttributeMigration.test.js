'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { Sequelize, DataTypes } = require('sequelize');
const createComment = require('../src/models/comment');
const createPost = require('../src/models/post');
const createPostImages = require('../src/models/post_images');
const createTag = require('../src/models/tag');
const { migrateLegacyAttributes } = require('../src/db/migrate-legacy-attributes');

test('legacy Spanish columns are renamed and comment dates are preserved', async () => {
  const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: ':memory:',
    logging: false
  });
  const models = {
    Comment: createComment(sequelize, DataTypes),
    Post: createPost(sequelize, DataTypes),
    Post_Images: createPostImages(sequelize, DataTypes),
    Tag: createTag(sequelize, DataTypes)
  };
  const queryInterface = sequelize.getQueryInterface();
  const timestamp = new Date('2024-01-02T03:04:05.000Z');

  try {
    await queryInterface.createTable('Posts', {
      id: { type: DataTypes.INTEGER, primaryKey: true },
      descripcion: { type: DataTypes.TEXT, allowNull: false },
      fechaPublicacion: { type: DataTypes.DATE, allowNull: false },
      userId: { type: DataTypes.INTEGER, allowNull: false }
    });
    await queryInterface.createTable('Comments', {
      id: { type: DataTypes.INTEGER, primaryKey: true },
      contenido: { type: DataTypes.TEXT, allowNull: false },
      fecha: { type: DataTypes.DATE, allowNull: false },
      createdAt: { type: DataTypes.DATE, allowNull: false },
      updatedAt: { type: DataTypes.DATE, allowNull: false },
      userId: { type: DataTypes.INTEGER, allowNull: false },
      postId: { type: DataTypes.INTEGER, allowNull: false }
    });
    await queryInterface.createTable('Tags', {
      id: { type: DataTypes.INTEGER, primaryKey: true },
      nombre: { type: DataTypes.STRING, allowNull: false }
    });
    await queryInterface.createTable('Post_Images', {
      id: { type: DataTypes.INTEGER, primaryKey: true },
      url: { type: DataTypes.STRING(255), allowNull: false },
      postId: { type: DataTypes.INTEGER, allowNull: false }
    });
    await queryInterface.bulkInsert('Posts', [{
      id: 1,
      descripcion: 'Legacy post',
      fechaPublicacion: timestamp,
      userId: 2
    }]);
    await queryInterface.bulkInsert('Comments', [{
      id: 1,
      contenido: 'Legacy comment',
      fecha: timestamp,
      createdAt: new Date('2025-02-03T04:05:06.000Z'),
      updatedAt: timestamp,
      userId: 2,
      postId: 1
    }]);
    await queryInterface.bulkInsert('Tags', [{ id: 1, nombre: 'legacy tag' }]);

    await migrateLegacyAttributes(sequelize, models);

    const post = await models.Post.findByPk(1);
    const comment = await models.Comment.findByPk(1);
    const tag = await models.Tag.findByPk(1);

    assert.equal(post.description, 'Legacy post');
    assert.equal(post.publishedAt.toISOString(), timestamp.toISOString());
    assert.equal(comment.content, 'Legacy comment');
    assert.equal(comment.createdAt.toISOString(), timestamp.toISOString());
    assert.equal(tag.name, 'legacy tag');

    const commentColumns = await queryInterface.describeTable('Comments');
    const imageColumns = await queryInterface.describeTable('Post_Images');
    assert.ok(!commentColumns.contenido);
    assert.ok(!commentColumns.fecha);
    assert.ok(imageColumns.publicId);
  } finally {
    await sequelize.close();
  }
});
