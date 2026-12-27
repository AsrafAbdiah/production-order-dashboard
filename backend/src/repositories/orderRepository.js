const toOrder = (row) => ({
  id: row.id,
  productName: row.product_name,
  quantity: row.quantity,
  status: row.status,
  dueDate: row.due_date,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

/** The only module that knows how orders are stored. */
function createOrderRepository(db) {
  return {
    async findPage({ status, limit, offset }) {
      const matching = db('orders').where(status ? { status } : {});

      const [rows, [{ total }]] = await Promise.all([
        matching.clone().orderBy(['due_date', 'id']).limit(limit).offset(offset),
        matching.clone().count({ total: '*' }),
      ]);
      return { orders: rows.map(toOrder), total: Number(total) };
    },

    async findById(id) {
      const row = await db('orders').where({ id }).first();
      return row ? toOrder(row) : null;
    },

    async create({ productName, quantity, dueDate, status }) {
      const now = new Date().toISOString();
      const [row] = await db('orders')
        .insert({
          product_name: productName,
          quantity,
          due_date: dueDate,
          status,
          created_at: now,
          updated_at: now,
        })
        .returning('*');
      return toOrder(row);
    },

    /**
     * Changes the status only if it is still `from`. Returns null when another
     * request changed the order first, so no update is silently overwritten.
     */
    async updateStatus(id, { from, to }) {
      const [row] = await db('orders')
        .where({ id, status: from })
        .update({ status: to, updated_at: new Date().toISOString() })
        .returning('*');
      return row ? toOrder(row) : null;
    },
  };
}

module.exports = { createOrderRepository };
