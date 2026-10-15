require('dotenv').config(); // <-- Esta línea es vital para leer el .env
const fs = require('fs');
const path = require('path');
const { Sequelize } = require('sequelize');

const projectRoot = path.resolve(__dirname, '../..');
const dialect = process.env.DB_DIALECT || 'sqlite';
const port = process.env.DB_PORT ? Number(process.env.DB_PORT) : undefined;
const logDatabaseChanges = sql => {
  const statement = sql.replace(/^Executing \([^)]*\):\s*/, '');
  if (/^(INSERT|UPDATE|DELETE|REPLACE)\b/i.test(statement)) {
    console.log(`[DB] ${statement}`);
  }
};

if (port !== undefined && (!Number.isInteger(port) || port < 1 || port > 65535)) {
  throw new Error('DB_PORT debe ser un número entero entre 1 y 65535');
}

const options = {
  host: process.env.DB_HOST || 'localhost',
  dialect,
  logging: process.env.DB_LOGGING === 'false' ? false : logDatabaseChanges
};

if (port !== undefined) {
  options.port = port;
}

if (dialect === 'sqlite') {
  options.storage = path.resolve(projectRoot, process.env.DB_STORAGE || 'src/db/unahur_social.sqlite');
  fs.mkdirSync(path.dirname(options.storage), { recursive: true });
}

const sequelize = new Sequelize(
  process.env.DB_NAME || 'unahur_social',
  process.env.DB_USER || '',
  process.env.DB_PASSWORD || '',
  options
);

module.exports = sequelize;