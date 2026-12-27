/** An expected failure that is safe to describe to the client. */
class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = this.constructor.name;
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

class ValidationError extends AppError {
  constructor(details) {
    super(400, 'VALIDATION_ERROR', 'Some of the submitted values are invalid.', details);
  }
}

class UnauthorizedError extends AppError {
  constructor(message) {
    super(401, 'UNAUTHORIZED', message);
  }
}

class NotFoundError extends AppError {
  constructor(message) {
    super(404, 'NOT_FOUND', message);
  }
}

class ConflictError extends AppError {
  constructor(message) {
    super(409, 'CONFLICT', message);
  }
}

class TooManyRequestsError extends AppError {
  constructor(message) {
    super(429, 'TOO_MANY_REQUESTS', message);
  }
}

module.exports = {
  AppError,
  ValidationError,
  UnauthorizedError,
  NotFoundError,
  ConflictError,
  TooManyRequestsError,
};
