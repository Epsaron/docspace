import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import routes from './routes/index.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';
import { ApiError } from './utils/ApiError.js';
import { getEnv } from './config/env.js';

export function createApp() {
  const env = getEnv();
  const app = express();

  app.set('trust proxy', 1);

  // Security headers
  app.use(helmet());

  // CORS configuration restricted to configured origins
  app.use(
    cors({
      origin(origin, callback) {
        // Allow server-to-server / curl / test requests without an Origin header
        if (!origin) return callback(null, true);
        const normalized = origin.replace(/\/+$/, '');
        if (env.allowedOrigins.includes(normalized)) {
          return callback(null, true);
        }
        return callback(ApiError.forbidden(`CORS policy blocked origin: ${origin}`));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  // Request logging (disabled during automated tests)
  if (env.NODE_ENV !== 'test') {
    app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
  }

  // Parse JSON bodies (5mb accommodates rich TipTap JSON documents safely)
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));

  // Mount API routes
  app.use('/api', routes);

  // Friendly root check
  app.get('/', (_req, res) => {
    res.json({
      success: true,
      message: 'DocSpace API is running',
      health: '/api/health',
    });
  });

  // 404 & centralized error handlers
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
