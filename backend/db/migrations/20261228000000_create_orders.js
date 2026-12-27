exports.up = (knex) =>
  knex.schema.createTable('orders', (table) => {
    table.increments('id');
    table.string('product_name', 120).notNullable();
    table.integer('quantity').notNullable().checkPositive();
    table.enu('status', ['Pending', 'In Progress', 'Completed']).notNullable().defaultTo('Pending');
    table.date('due_date').notNullable();
    table.timestamp('created_at').notNullable();
    table.timestamp('updated_at').notNullable();

    // These match the two list queries: all orders by due date, and one status by due date.
    // Including id keeps the sort stable, so rows do not jump between pages.
    table.index(['due_date', 'id'], 'orders_due_date_idx');
    table.index(['status', 'due_date', 'id'], 'orders_status_due_date_idx');
  });

exports.down = (knex) => knex.schema.dropTable('orders');
