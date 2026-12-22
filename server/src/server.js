import { loadEnv } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { createApp } from './app.js';

async function bootstrap() {
  const env = loadEnv();

  await connectDB(env.MONGODB_URI);
  console.log('[DocSpace] Connected to MongoDB (database: docspace)');

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`[DocSpace] API server running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  server.on('error', async (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `[DocSpace] Port ${env.PORT} is already in use. Stop the existing process or change PORT in server/.env.`
      );
    } else {
      console.error('[DocSpace] Server error:', err.message);
    }
    await disconnectDB();
    process.exit(1);
  });

  const shutdown = async (signal) => {
    console.log(`[DocSpace] ${signal} received, shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  console.error('[DocSpace] Failed to start server:', err.message);
  process.exit(1);
});
