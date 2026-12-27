const path = require('node:path');
const { databaseFile } = require('./src/config');

module.exports = {
  client: 'better-sqlite3',
  connection: { filename: databaseFile },
  useNullAsDefault: true,
  migrations: { directory: path.join(__dirname, 'db/migrations') },
  seeds: { directory: path.join(__dirname, 'db/seeds') },
};
