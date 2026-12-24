import { AppError } from '../utils/errors.js';
import { env } from '../config/env.js';

export function notFoundHandler(_req, res) {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'Endpoint not found.',
    },
  });
}

export function errorHandler(err, _req, res, _next) {
  // Invalid JSON body from express.json()
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Request body must be valid JSON.',
      },
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    });
  }

  // Fallback mapping for PostgreSQL constraint/input errors
  if (err?.code === '22P02') {
    return res.status(400).json({
      error: {
        code: 'INVALID_INPUT',
        message: 'Invalid input syntax.',
      },
    });
  }

  if (err?.code === '23505') {
    return res.status(409).json({
      error: {
        code: 'CONFLICT',
        message: 'A record with these details already exists.',
      },
    });
  }

  if (err?.code === '23514') {
    return res.status(422).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'One or more values violate database constraints.',
      },
    });
  }

  if (env.NODE_ENV !== 'test') {
    console.error('Unhandled error:', err);
  }

  return res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred.',
    },
  });
}
