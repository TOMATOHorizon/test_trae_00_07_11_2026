/**
 * This is the API server app
 */

import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import webhookRoutes from './routes/webhook.js';
import messagesRoutes, { statsRouter } from './routes/messages.js';
import piAgentRoutes from './routes/piAgent.js';
import configRoutes from './routes/config.js';
import simulateRoutes from './routes/simulate.js';

// load env
dotenv.config();

const app: express.Application = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

/**
 * API Routes
 */
app.use('/webhook', webhookRoutes);
app.use('/api/messages', messagesRoutes);
app.use('/api/stats', statsRouter);
app.use('/api/pi-agent', piAgentRoutes);
app.use('/api/config', configRoutes);
app.use('/api/simulate', simulateRoutes);

/**
 * health check
 */
app.use('/api/health', (_req: Request, res: Response): void => {
  res.status(200).json({
    success: true,
    message: 'ok',
  });
});

/**
 * error handler middleware
 */
app.use((error: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[app] unhandled error:', error);
  res.status(500).json({
    success: false,
    error: 'Server internal error',
  });
});

/**
 * 404 handler
 */
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'API not found',
  });
});

export default app;
