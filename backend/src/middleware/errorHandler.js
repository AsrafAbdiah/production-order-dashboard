const { AppError, NotFoundError } = require('../errors/AppError');

function notFoundHandler(req, res, next) {
  next(new NotFoundError(`No route matches ${req.method} ${req.path}.`));
}

/** Express and its body parser mark client mistakes, such as malformed JSON, with a 4xx status. */
function fromFrameworkError(err) {
  if (err.type === 'entity.parse.failed') {
    return new AppError(400, 'INVALID_JSON', 'The request body is not valid JSON.');
  }
  if (err.status >= 400 && err.status < 500) {
    return new AppError(err.status, 'BAD_REQUEST', 'The request could not be processed.');
  }
  return null;
}

// Express recognises error handlers by their four parameters, so `next` must stay.
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  const known = err instanceof AppError ? err : fromFrameworkError(err);
  if (!known) console.error(err);

  const { status, code, message, details } =
    known ?? new AppError(500, 'INTERNAL_ERROR', 'Something went wrong. Please try again.');

  return res.status(status).json({ error: { code, message, details } });
}

module.exports = { notFoundHandler, errorHandler };
