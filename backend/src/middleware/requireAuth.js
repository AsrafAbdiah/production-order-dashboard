const { UnauthorizedError } = require('../errors/AppError');
const { readToken } = require('../services/tokens');

/** Lets a request through only with a valid "Authorization: Bearer <token>" header. */
function requireAuth(req, res, next) {
  const [scheme, token] = (req.get('Authorization') ?? '').split(' ');
  const user = scheme.toLowerCase() === 'bearer' && token ? readToken(token) : null;

  if (!user) return next(new UnauthorizedError('Please log in to continue.'));
  req.user = user;
  return next();
}

module.exports = { requireAuth };
