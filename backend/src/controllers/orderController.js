/** Translates between HTTP and the order service. Express 5 forwards rejected promises. */
function createOrderController(orderService) {
  return {
    async list(req, res) {
      res.json(await orderService.listOrders(req.validated.query));
    },

    async summarize(req, res) {
      res.json({ data: await orderService.summarizeOrders() });
    },

    async create(req, res) {
      res.status(201).json({ data: await orderService.createOrder(req.validated.body) });
    },

    async updateStatus(req, res) {
      const { params, body } = req.validated;
      res.json({ data: await orderService.updateOrderStatus(params.id, body.status) });
    },
  };
}

module.exports = { createOrderController };
