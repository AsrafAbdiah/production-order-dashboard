const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const config = require('./config');
const { createOrderRepository } = require('./repositories/orderRepository');
const { createUserRepository } = require('./repositories/userRepository');
const { createOrderService } = require('./services/orderService');
const { createAuthService } = require('./services/authService');
const { createOrderController } = require('./controllers/orderController');
const { createAuthController } = require('./controllers/authController');
const { createOrderRoutes } = require('./routes/orderRoutes');
const { createAuthRoutes } = require('./routes/authRoutes');
const { requireAuth } = require('./middleware/requireAuth');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

/** Builds the app around a database, so tests can supply their own. */
function createApp({ db }) {
  const orderController = createOrderController(createOrderService(createOrderRepository(db)));
  const authController = createAuthController(createAuthService(createUserRepository(db)));

  const app = express();
  app.set('trust proxy', config.trustProxyHops);
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json({ limit: '10kb' }));

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', createAuthRoutes(authController));
  app.use('/api/orders', requireAuth, createOrderRoutes(orderController));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
