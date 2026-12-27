const { Router } = require('express');
const { validate } = require('../middleware/validate');
const { createLoginRateLimit } = require('../middleware/loginRateLimit');
const { loginBody } = require('../validation/authSchemas');

function createAuthRoutes(controller) {
  const router = Router();
  router.post('/login', createLoginRateLimit(), validate({ body: loginBody }), controller.login);
  return router;
}

module.exports = { createAuthRoutes };
