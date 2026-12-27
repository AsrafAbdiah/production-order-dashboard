const { ConflictError, NotFoundError } = require('../errors/AppError');
const { ORDER_STATUS, NEXT_STATUSES, canTransition } = require('./orderStatus');

/** Tells the client which status changes are allowed, so the rules live only here. */
const present = (order) => ({ ...order, nextStatuses: NEXT_STATUSES[order.status] });

/** Business rules for orders. Knows nothing about HTTP or SQL. */
function createOrderService(orderRepository) {
  return {
    async listOrders({ page, limit, status }) {
      const { orders, total } = await orderRepository.findPage({
        status,
        limit,
        offset: (page - 1) * limit,
      });
      return {
        data: orders.map(present),
        meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
      };
    },

    async createOrder(input) {
      return present(await orderRepository.create({ ...input, status: ORDER_STATUS.PENDING }));
    },

    async updateOrderStatus(id, nextStatus) {
      const order = await orderRepository.findById(id);
      if (!order) throw new NotFoundError(`Order ${id} does not exist.`);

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
