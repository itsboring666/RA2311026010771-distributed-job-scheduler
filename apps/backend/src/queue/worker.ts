import { Worker, Job } from 'bullmq';
import { logger } from '../logger';
import { JobPayload } from '@job-scheduler/shared-types';

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

export const setupWorker = () => {
  const worker = new Worker(
    'job-queue',
    async (job: Job<JobPayload>) => {
      logger.info(`Processing job ${job.id} of type ${job.data.type}`);
      // Business logic will go here
    },
    {
      connection: {
        url: redisUrl,
      },
    }
  );

  worker.on('completed', (job) => {
    logger.info(`Job ${job.id} completed successfully`);
  });

  worker.on('failed', (job, err) => {
    logger.error(`Job ${job?.id} failed with error: ${err.message}`);
  });

  return worker;
};
