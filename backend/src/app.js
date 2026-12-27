const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const config = require('./config');
const { createOrderRepository } = require('./repositories/orderRepository');
const { createOrderService } = require('./services/orderService');
const { createOrderController } = require('./controllers/orderController');
const { createOrderRoutes } = require('./routes/orderRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

/** Builds the app around a database, so tests can supply their own. */
function createApp({ db }) {
  const orderService = createOrderService(createOrderRepository(db));

  const app = express();
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json({ limit: '10kb' }));

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api/orders', createOrderRoutes(createOrderController(orderService)));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
