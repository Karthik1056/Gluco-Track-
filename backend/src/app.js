import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { query } from './config/db.js';
import authRoutes from './modules/auth/auth.routes.js';
import readingsRoutes from './modules/readings/readings.routes.js';
import reportsRoutes from './modules/reports/reports.routes.js';
import doctorRoutes from './modules/doctor/doctor.routes.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        // Allow same-origin / non-browser requests (curl, healthchecks, Supertest)
        if (!origin) return callback(null, true);
        if (env.CORS_ORIGINS.includes(origin)) return callback(null, true);
        return callback(null, false);
      },
      credentials: false,
      allowedHeaders: ['Content-Type', 'Authorization'],
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    }),
  );
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/v1/health', async (_req, res) => {
    await query('SELECT 1');
    res.status(200).json({
      data: {
        status: 'ok',
        db: 'ok',
        timezone: env.APP_TIMEZONE,
      },
    });
  });

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/readings', readingsRoutes);
  app.use('/api/v1/reports', reportsRoutes);
  app.use('/api/v1/doctor', doctorRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
