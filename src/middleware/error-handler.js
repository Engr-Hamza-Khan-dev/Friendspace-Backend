import mongoose from 'mongoose';
import env from '../config/env.js';
import { sendError } from '../utils/api-response.js';
import { logger } from './request-logger.js';

/**
 * Centralized Express error-handling middleware.
 */
export function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || null;

  // Mongoose invalid ObjectId
  if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  // Mongoose validation error
  if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = 'Database validation failed';
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }

  // MongoDB duplicate key error
  if (err?.code === 11000) {
    statusCode = 409;
    const fields = Object.keys(err.keyPattern || {});
    message = fields.length
      ? `Duplicate value for field(s): ${fields.join(', ')}`
      : 'Duplicate resource conflict';
  }

  if (statusCode >= 500) {
    logger.error(
      {
        err: {
          name: err.name,
          message: err.message,
          stack: env.NODE_ENV === 'production' ? undefined : err.stack,
        },
        requestId: req.id,
        method: req.method,
        url: req.originalUrl,
      },
      'Unhandled server error'
    );
  }

  if (env.NODE_ENV === 'production' && statusCode >= 500 && !err.isOperational) {
    message = 'Internal server error';
    errors = null;
  }

  return sendError(res, statusCode, message, errors);
}
