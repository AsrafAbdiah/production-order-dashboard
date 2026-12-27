const { Router } = require('express');
const { validate } = require('../middleware/validate');
const schemas = require('../validation/orderSchemas');

function createOrderRoutes(controller) {
  const router = Router();

  router.get('/', validate({ query: schemas.listOrdersQuery }), controller.list);
  router.get('/summary', controller.summarize);
  router.post('/', validate({ body: schemas.createOrderBody }), controller.create);
  router.patch(
    '/:id',
    validate({ params: schemas.orderParams, body: schemas.updateOrderBody }),
    controller.updateStatus,
  );

  return router;
}

module.exports = { createOrderRoutes };
