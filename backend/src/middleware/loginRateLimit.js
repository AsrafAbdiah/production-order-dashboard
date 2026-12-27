const { rateLimit } = require('express-rate-limit');
const { TooManyRequestsError } = require('../errors/AppError');

const WINDOW_MINUTES = 15;
const MAX_FAILED_ATTEMPTS = 10;

/** Slows down password guessing. Counts failed logins per client address, in memory. */
const createLoginRateLimit = () =>
  rateLimit({
    windowMs: WINDOW_MINUTES * 60 * 1000,
    limit: MAX_FAILED_ATTEMPTS,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res, next) =>
      next(new TooManyRequestsError('Too many failed logins. Please try again later.')),
  });

module.exports = { createLoginRateLimit, MAX_FAILED_ATTEMPTS };
