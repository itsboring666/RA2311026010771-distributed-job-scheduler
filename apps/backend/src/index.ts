import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { logger } from './logger';
import { setupWorker } from './queue/worker';
import { PrismaClient } from '@prisma/client';
import authRoutes from './routes/auth.routes';
import organizationRoutes from './routes/organization.routes';
import projectRoutes from './routes/project.routes';
import statisticsRoutes from './routes/statistics.routes';
import queueRoutes from './routes/queue.routes';
import jobRoutes from './routes/job.routes';
import workerRoutes from './routes/worker.routes';
import dlqRoutes from './routes/dlq.routes';
import logRoutes from './routes/log.routes';
import projectStatisticsRoutes from './routes/project-statistics.routes';
import { errorMiddleware } from './middlewares/error.middleware';
import { setupSwagger } from './config/swagger';

dotenv.config();

import http from 'http';
import { initSocket } from './socket';
import { queueManager } from './queue/queue-manager';

const app = express();
const port = process.env.PORT || 4000;
const prisma = new PrismaClient();

const server = http.createServer(app);
initSocket(server);

app.use(cors());
app.use(express.json());

// Setup Swagger Documentation
setupSwagger(app);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/organizations', organizationRoutes);
app.use('/api/organizations/:orgId/projects', projectRoutes);
app.use('/api/organizations/:orgId/statistics', statisticsRoutes);
app.use('/api/organizations/:orgId/projects/:projectId/queues', queueRoutes);
app.use('/api/projects/:projectId/queues/:queueId/jobs', jobRoutes);
app.use('/api/projects/:projectId/workers', workerRoutes);
app.use('/api/projects/:projectId/dlq', dlqRoutes);
app.use('/api/projects/:projectId/logs', logRoutes);
app.use('/api/projects/:projectId/statistics', projectStatisticsRoutes);

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    // Check DB connection
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({ status: 'ok', db: 'connected' });
  } catch (error) {
    logger.error('Health check failed', error);
    res.status(500).json({ status: 'error', db: 'disconnected' });
  }
});

/**
 * Bootstrap: Re-hydrate all existing queues from DB into BullMQ on startup.
 * This ensures that after a server restart, previously-created queues are
 * immediately active so jobs can be enqueued without error.
 */
async function bootstrapQueues() {
  try {
    const queues = await prisma.projectQueue.findMany();
    logger.info(`[Bootstrap] Rehydrating ${queues.length} queues into BullMQ...`);
    for (const q of queues) {
      try {
        await queueManager.setupQueue(q.id, q.name, q.concurrency);
        logger.info(`[Bootstrap] Queue "${q.name}" (${q.id}) is ready.`);
      } catch (err: any) {
        logger.error(`[Bootstrap] Failed to setup queue "${q.name}": ${err.message}`);
      }
    }
    logger.info('[Bootstrap] All queues are live.');
  } catch (err: any) {
    logger.error('[Bootstrap] Failed to bootstrap queues:', err.message);
  }
}

if (process.env.NODE_ENV !== 'test') {
  setupWorker();
}

if (require.main === module) {
  server.listen(port, async () => {
    logger.info(`Backend server listening on port ${port}`);
    logger.info(`Swagger docs available at http://localhost:${port}/api-docs`);
    await bootstrapQueues();
    queueManager.startHeartbeat();
    logger.info('[Heartbeat] Worker heartbeat loop started.');
  });
}

export { app, server };
