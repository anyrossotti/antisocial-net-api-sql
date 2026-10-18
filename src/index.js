require('dotenv').config();

const app = require('./app');
const sequelize = require('./config/database');
const models = require('./models');
const { migrateLegacyAttributes } = require('./db/migrate-legacy-attributes');
const { getCommentExpirationMonths } = require('./config/commentExpiration');
const { validateImageStorageConfig } = require('./config/imageStorage');

const PORT = process.env.PORT || 3000;

async function main() {
  try {
    getCommentExpirationMonths();
    validateImageStorageConfig();

    await migrateLegacyAttributes(sequelize, models);
    await sequelize.sync({ force: false });
    console.log('Base de datos y tablas sincronizadas correctamente.');

    app.listen(PORT, () => {
      console.log(`Servidor corriendo en el puerto ${PORT}`);
    });
  } catch (error) {
    console.error('Error al iniciar el servidor:', error.message);
    process.exit(1);
  }
}

main();