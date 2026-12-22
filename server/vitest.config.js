import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    testTimeout: 30000,
    hookTimeout: 180000,
    fileParallelism: false,
    env: {
      NODE_ENV: 'test',
      JWT_SECRET: 'test-only-jwt-secret-key-min-32-chars',
      CLIENT_URL: 'http://localhost:5173',
      MAX_UPLOAD_SIZE_MB: '2',
    },
  },
});
