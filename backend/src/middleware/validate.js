const { ValidationError } = require('../errors/AppError');

/**
 * Checks parts of the request against Zod schemas, e.g. validate({ body: schema }).
 * Clean values go on req.validated, because req.query is read-only in Express 5.
 */
function validate(schemas) {
  return (req, res, next) => {
    const validated = {};
    const details = [];

    for (const [source, schema] of Object.entries(schemas)) {
      const result = schema.safeParse(req[source]);
      if (result.success) {
        validated[source] = result.data;
      } else {
        details.push(
          ...result.error.issues.map((issue) => ({
            field: issue.path.join('.') || source,
            message: issue.message,
          })),
        );
      }
    }

    if (details.length > 0) return next(new ValidationError(details));
    req.validated = validated;
    return next();
  };
}

module.exports = { validate };
