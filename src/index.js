require('dotenv').config();

const app = require('./app');
const sequelize = require('./config/database');
require('./models');
const { getCommentExpirationMonths } = require('./config/commentExpiration');

const PORT = process.env.PORT || 3000;

async function main() {
  try {
    getCommentExpirationMonths();

    // sync() crea las tablas si no existen según los modelos definidos
    await sequelize.sync({ force: false }); // force: true elimina y recrea las tablas, alter: true actualiza las tablas existentes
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