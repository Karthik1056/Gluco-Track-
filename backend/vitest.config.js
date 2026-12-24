import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    fileParallelism: false,
    testTimeout: 15000,
    hookTimeout: 15000,
    env: {
      NODE_ENV: 'test',
      DATABASE_URL:
        process.env.TEST_DATABASE_URL ||
        'postgresql://glucotrack:glucotrack_dev_password@localhost:5432/glucotrack_test',
      JWT_SECRET: 'glucotrack-test-jwt-secret-key-at-least-32-chars',
      JWT_EXPIRES_IN: '24h',
      APP_TIMEZONE: 'Asia/Kolkata',
    },
  },
});
