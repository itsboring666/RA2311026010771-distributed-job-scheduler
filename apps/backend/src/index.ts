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

if (process.env.NODE_ENV !== 'test') {
  setupWorker();
}

if (require.main === module) {
  server.listen(port, () => {
    logger.info(`Backend server listening on port ${port}`);
    logger.info(`Swagger docs available at http://localhost:${port}/api-docs`);
  });
}

export { app, server };
