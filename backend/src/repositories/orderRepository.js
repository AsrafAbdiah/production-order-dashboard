const toOrder = (row) => ({
  id: row.id,
  productName: row.product_name,
  quantity: row.quantity,
  status: row.status,
  dueDate: row.due_date,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

/** Matches part of a product name, or an order ID typed as "12" or "PO-0012". */
function applySearch(query, search) {
  if (!search) return;
  const literalText = search.replace(/[\\%_]/g, '\\$&'); // % and _ are wildcards in LIKE.
  const orderId = search.match(/^(?:po-)?0*(\d{1,9})$/i)?.[1];

  query.where((match) => {
    match.whereRaw("lower(product_name) LIKE lower(?) ESCAPE '\\'", [`%${literalText}%`]);
    if (orderId) match.orWhere({ id: Number(orderId) });
  });
}

/** The only module that knows how orders are stored. */
function createOrderRepository(db) {
  return {
    /** Earliest due date first, with completed orders after all open ones. */
    async findPage({ status, search, limit, offset }) {
      const query = db('orders').limit(limit).offset(offset);
      applySearch(query, search);

      // Each sort is written to match an index. See the migrations.
      if (status) query.where({ status }).orderBy(['due_date', 'id']);
      else query.orderByRaw("(status = 'Completed'), due_date, id");

      return (await query).map(toOrder);
    },

    /** Counts matching orders by status, e.g. { Pending: 4 }. Statuses without orders are absent. */
    async countByStatus({ search }) {
      const query = db('orders').select('status').count({ count: '*' }).groupBy('status');
      applySearch(query, search);
      return Object.fromEntries((await query).map((row) => [row.status, Number(row.count)]));
    },

    /** Totals for open orders. Dates are inclusive YYYY-MM-DD strings. */
    async summarizeOpen({ today, soonUntil }) {
      const row = await db('orders')
        .whereNot({ status: 'Completed' })
        .count({ open: '*' })
        .sum({ units: 'quantity' })
        .select(
          db.raw('SUM(CASE WHEN due_date < ? THEN 1 ELSE 0 END) AS late', [today]),
          db.raw('SUM(CASE WHEN due_date BETWEEN ? AND ? THEN 1 ELSE 0 END) AS due_soon', [
            today,
            soonUntil,
          ]),
        )
        .first();
      // SUM is null when there are no open orders.
      return {
        openOrders: Number(row.open),
        lateOrders: Number(row.late ?? 0),
        dueSoonOrders: Number(row.due_soon ?? 0),
        openUnits: Number(row.units ?? 0),
      };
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
