const fs = require('node:fs');
const path = require('node:path');
const knex = require('knex');
const knexConfig = require('../knexfile');

/** Opens a database. Tests pass ':memory:' to get an isolated one. */
function createDb(filename = knexConfig.connection.filename) {
  if (filename !== ':memory:') {
    fs.mkdirSync(path.dirname(filename), { recursive: true });
  }
  return knex({ ...knexConfig, connection: { filename } });
}

module.exports = { createDb };
