export class AppError extends Error {
  constructor(message, statusCode = 400, code = 'APP_ERROR') {
    super(message)
    this.statusCode = statusCode
    this.code = code
    this.name = this.constructor.name
    Error.captureStackTrace(this, this.constructor)
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized') {
    super(message, 401, 'UNAUTHORIZED')
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Forbidden') {
    super(message, 403, 'FORBIDDEN')
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 404, 'NOT_FOUND')
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Validation error', details = null) {
    super(message, 400, 'VALIDATION_ERROR')
    this.details = details
  }
}

export class RateLimitError extends AppError {
  constructor(message = 'Rate limit exceeded') {
    super(message, 429, 'RATE_LIMIT')
  }
}

export class InstanceNotConnectedError extends AppError {
  constructor(message = 'Instance not connected') {
    super(message, 400, 'INSTANCE_NOT_CONNECTED')
  }
}

export class PlanLimitError extends AppError {
  constructor(message, limit, current) {
    super(message, 429, 'PLAN_LIMIT')
    this.limit = limit
    this.current = current
  }
}
