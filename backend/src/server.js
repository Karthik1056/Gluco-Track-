import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from './config/env.js';
import { closePool, query } from './config/db.js';
import { createApp } from './app.js';

export async function startServer() {
  await query('SELECT 1');
  const app = createApp();

  const server = app.listen(env.PORT, '0.0.0.0', () => {
    console.log(`Sweety API listening on http://localhost:${env.PORT}`);
  });

  const shutdown = async (signal) => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT', () => shutdown('SIGINT'));

  return server;
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
