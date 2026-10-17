'use strict';

const migrateLegacyAttributes = async (sequelize, models) => {
  const queryInterface = sequelize.getQueryInterface();

  await sequelize.transaction(async transaction => {
    const tableNames = new Set(await queryInterface.showAllTables({ transaction }));
    const hasTable = tableName => tableNames.has(tableName);
    const getColumns = async tableName => (
      hasTable(tableName)
        ? queryInterface.describeTable(tableName, { transaction })
        : {}
    );
    const renameColumn = async (tableName, oldName, newName) => {
      const columns = await getColumns(tableName);
      if (columns[oldName] && !columns[newName]) {
        await queryInterface.renameColumn(
          tableName,
          oldName,
          newName,
          { transaction }
        );
      }
    };

    await renameColumn('Posts', 'descripcion', 'description');
    await renameColumn('Posts', 'fechaPublicacion', 'publishedAt');
    await renameColumn('Comments', 'contenido', 'content');
    await renameColumn('Tags', 'nombre', 'name');

    const imageColumns = await getColumns('Post_Images');
    if (imageColumns.url && !imageColumns.publicId) {
      await queryInterface.addColumn('Post_Images', 'publicId', {
        type: models.Post_Images.rawAttributes.publicId.type,
        allowNull: true
      }, { transaction });
    }

    const commentColumns = await getColumns('Comments');
    if (commentColumns.fecha && commentColumns.createdAt) {
      await models.Comment.update(
        { createdAt: sequelize.col('fecha') },
        { where: {}, silent: true, transaction }
      );
      await queryInterface.removeColumn('Comments', 'fecha', { transaction });
    }
  });
};

module.exports = { migrateLegacyAttributes };
