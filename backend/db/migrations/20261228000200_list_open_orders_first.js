// The list now shows completed orders last, so its index has to match that sort.
// Knex has no builder for an index on an expression.
exports.up = async (knex) => {
  await knex.schema.alterTable('orders', (table) => {
    table.dropIndex(['due_date', 'id'], 'orders_due_date_idx');
  });
  await knex.raw(
    "CREATE INDEX orders_open_first_idx ON orders ((status = 'Completed'), due_date, id)",
  );
};

exports.down = async (knex) => {
  await knex.raw('DROP INDEX orders_open_first_idx');
  await knex.schema.alterTable('orders', (table) => {
    table.index(['due_date', 'id'], 'orders_due_date_idx');
  });
};
