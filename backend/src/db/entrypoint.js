import { env } from '../config/env.js';
import { runMigrations } from './migrate.js';
import { runSeed } from './seed.js';
import { startServer } from '../server.js';

async function bootstrap() {
  console.log('Running database migrations...');
  await runMigrations();

  if (env.SEED_ON_START) {
    console.log('SEED_ON_START=true -> running idempotent seed...');
    await runSeed();
  }

  await startServer();
}

bootstrap().catch((err) => {
  console.error('Failed to bootstrap GlucoTrack backend:', err);
  process.exit(1);
});
