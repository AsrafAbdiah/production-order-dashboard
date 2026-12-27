exports.up = (knex) =>
  knex.schema.createTable('users', (table) => {
    table.increments('id');
    table.string('username', 60).notNullable().unique();
    table.string('password_hash').notNullable();
    table.timestamp('created_at').notNullable();
  });

exports.down = (knex) => knex.schema.dropTable('users');
