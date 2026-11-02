'use strict';

const path = require('node:path');

const projectRoot = path.resolve(__dirname, '..');

process.env.PORT = process.env.PORT || '3000';
process.env.DB_DIALECT = 'sqlite';
process.env.DB_STORAGE = path.join(projectRoot, 'src', 'db', 'postman.sqlite');
process.env.IMAGE_STORAGE = 'local';
process.env.UPLOAD_DIRECTORY = path.join(projectRoot, 'uploads-postman');

require(path.join(projectRoot, 'src', 'index'));
