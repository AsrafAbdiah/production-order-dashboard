const { ConflictError, NotFoundError } = require('../errors/AppError');
const { today, addDays } = require('../dates');
const { ORDER_STATUS, NEXT_STATUSES, canTransition } = require('./orderStatus');
const { calculatePriorityScore } = require('./priorityScore');

/**
 * Adds the values the client needs but the database does not store. The score
 * changes every day, and sending nextStatuses keeps the status rules in one place.
 */
const present = (order) => ({
  ...order,
  priorityScore: calculatePriorityScore(order, today()),
  nextStatuses: NEXT_STATUSES[order.status],
});

/** "Due soon" means due today or within this many days. */
const DUE_SOON_DAYS = 7;

/** Business rules for orders. Knows nothing about HTTP or SQL. */
function createOrderService(orderRepository) {
  return {
    async listOrders({ page, limit, status, search }) {
      const [orders, counts] = await Promise.all([
        orderRepository.findPage({ status, search, limit, offset: (page - 1) * limit }),
        orderRepository.countByStatus({ search }),
      ]);
      const statusCounts = Object.fromEntries(
        Object.values(ORDER_STATUS).map((name) => [name, counts[name] ?? 0]),
      );
      const total = status
        ? statusCounts[status]
        : Object.values(statusCounts).reduce((sum, count) => sum + count, 0);

      return {
        data: orders.map(present),
        meta: { page, limit, total, totalPages: Math.ceil(total / limit), statusCounts },
      };
    },

    async summarizeOrders() {
      return orderRepository.summarizeOpen({
        today: today(),
        soonUntil: addDays(today(), DUE_SOON_DAYS),
      });
    },

    async createOrder(input) {
      return present(await orderRepository.create({ ...input, status: ORDER_STATUS.PENDING }));
    },

    async updateOrderStatus(id, nextStatus) {
      const order = await orderRepository.findById(id);
      if (!order) throw new NotFoundError(`Order ${id} does not exist.`);

      // Usually someone else made the same change a moment earlier.
      if (order.status === nextStatus) {
        throw new ConflictError(`This order is already ${nextStatus}.`);
      }
      if (!canTransition(order.status, nextStatus)) {
        throw new ConflictError(`An order cannot go from ${order.status} to ${nextStatus}.`);
      }

      const updated = await orderRepository.updateStatus(id, {
        from: order.status,
        to: nextStatus,
      });
      if (!updated) {
        throw new ConflictError('This order was just changed by someone else. Refresh and retry.');
      }
      return present(updated);
    },
  };
}

module.exports = { createOrderService };
