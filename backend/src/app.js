import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { generalApiLimiter } from './middleware/rateLimiters.js';
import adminRoutes from './routes/adminRoutes.js';
import customerRoutes from './routes/customerRoutes.js';
import expansionRoutes from './routes/expansionRoutes.js';
import feedbackRoutes from './routes/feedbackRoutes.js';
import publicRoutes from './routes/publicRoutes.js';
import workerRoutes from './routes/workerRoutes.js';
import { sanitizeMiddleware } from './utils/sanitize.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (env.frontendUrls.includes(origin) || !env.isProd) {
          return callback(null, true);
        }
        return callback(new Error('CORS origin not allowed'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());
  app.use(sanitizeMiddleware);

  if (env.nodeEnv !== 'test') {
    app.use(morgan(env.isProd ? 'combined' : 'dev'));
  }

  app.use('/api', generalApiLimiter);

  app.get('/', (_req, res) => {
    res.json({
      name: 'KAAMCHOWK API',
      tagline: 'Har Kaam, Ek Hi Jagah.',
      health: '/api/health',
    });
  });

  app.use('/api', publicRoutes);
  app.use('/api/workers', workerRoutes);
  app.use('/api/customers', customerRoutes);
  app.use('/api', feedbackRoutes);
  app.use('/api', expansionRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
