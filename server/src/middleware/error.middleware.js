import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';

export function notFoundHandler(req, _res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || null;

  // Mongoose duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0] || 'resource';
    message =
      field === 'email'
        ? 'An account with this email already exists'
        : `Duplicate value for ${field}`;
  }

  // Mongoose validation error
  if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    message = errors[0]?.message || 'Validation failed';
  }

  // Mongoose CastError (bad ObjectId)
  if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid ${err.path} format`;
  }

  // Express JSON syntax error
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON payload';
  }

  // Payload too large from express.json
  if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request payload exceeds the maximum allowed size';
  }

  // Never leak stack traces or internal errors in production
  const isProd = process.env.NODE_ENV === 'production';
  if (statusCode === 500 && isProd) {
    message = 'An unexpected server error occurred. Please try again later.';
  }

  if (statusCode >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('[DocSpace API Error]', err);
  }

  const payload = {
    success: false,
    message,
  };

  if (errors && errors.length > 0) {
    payload.errors = errors;
  }

  if (!isProd && statusCode >= 500 && err.stack && process.env.NODE_ENV === 'development') {
    payload.stack = err.stack;
  }

  return res.status(statusCode).json(payload);
}
