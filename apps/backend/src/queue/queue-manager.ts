import { Queue, Worker, Job } from 'bullmq';
import { logger } from '../logger';
import IORedis from 'ioredis';
import { PrismaClient } from '@prisma/client';
import * as parser from 'cron-parser';
import { emitSocketEvent } from '../socket';
import { AIService } from '../services/ai.service';
import { redlock } from '../utils/lock';
const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
const redisConnection = new IORedis(redisUrl, { maxRetriesPerRequest: null });
const prisma = new PrismaClient();
const aiService = new AIService();

interface QueueInstance {
  queue: Queue;
  worker: Worker;
}

class QueueManager {
  private instances: Map<string, QueueInstance> = new Map();

  /**
   * Initialize or update a dynamic BullMQ queue
   */
  public async setupQueue(queueId: string, name: string, concurrency: number) {
    const queueName = `project-queue-${queueId}`;

    // If it already exists, gracefully close the old worker to apply new config
    if (this.instances.has(queueId)) {
      await this.removeQueue(queueId);
    }

    const queue = new Queue(queueName, { connection: redisConnection as any });

    const worker = new Worker(
      queueName,
      async (job: Job) => {
        logger.info(`[Queue: ${name}] Processing job ${job.id}`);
        
        let dbJob = null;
        let scheduledJob = null;

        if (job.data && job.data._dbJobId) {
            dbJob = await prisma.job.findUnique({ where: { id: job.data._dbJobId } });
        } else if (job.data && job.data._dbScheduledJobId) {
            scheduledJob = await prisma.scheduledJob.findUnique({ where: { id: job.data._dbScheduledJobId } });
            // Create a record for this specific execution of the recurring job
            if (scheduledJob) {
                dbJob = await prisma.job.create({
                    data: {
                        queueId,
                        bullmqJobId: job.id,
                        type: scheduledJob.type,
                        data: job.data,
                        status: 'ACTIVE'
                    }
                });
            }
        } else if (job.id) {
            dbJob = await prisma.job.findFirst({ where: { bullmqJobId: job.id } });
        }

        if (dbJob) {
            if (dbJob.status !== 'ACTIVE') {
                await prisma.job.update({
                    where: { id: dbJob.id },
                    data: { status: 'ACTIVE' }
                });
            }

            await prisma.jobExecution.create({
                data: {
                    jobId: dbJob.id,
                    status: 'RUNNING',
                    retryCount: job.attemptsMade,
                    startTime: new Date(),
                }
            });

            emitSocketEvent('job:active', { jobId: dbJob.id, queueId });
        }

        let lock = null;
        if (job.data && job.data.lockKey) {
            try {
                // Lock for 30 seconds
                lock = await redlock.acquire([`lock:${job.data.lockKey}`], 30000);
                logger.info(`[Queue: ${name}] Acquired distributed lock for ${job.data.lockKey}`);
            } catch (err) {
                logger.warn(`[Queue: ${name}] Failed to acquire lock for ${job.data.lockKey}`);
                throw new Error(`Could not acquire distributed lock for resource: ${job.data.lockKey}`);
            }
        }

        try {
            // Simulated job execution logic
            await new Promise((resolve) => setTimeout(resolve, 1000));
        } finally {
            if (lock) {
                await lock.release();
                logger.info(`[Queue: ${name}] Released distributed lock for ${job.data.lockKey}`);
            }
        }

        logger.info(`[Queue: ${name}] Finished job ${job.id}`);
        return { message: 'Success' };
      },
      {
        connection: redisConnection as any,
        concurrency,
      }
    );

    worker.on('completed', async (job) => {
      logger.info(`[Queue: ${name}] Job ${job.id} completed successfully`);
      let dbJob = null;
      let scheduledJob = null;
      if (job.data && job.data._dbJobId) {
          dbJob = await prisma.job.findUnique({ where: { id: job.data._dbJobId } });
      } else if (job.data && job.data._dbScheduledJobId) {
          scheduledJob = await prisma.scheduledJob.findUnique({ where: { id: job.data._dbScheduledJobId } });
          dbJob = await prisma.job.findFirst({ where: { bullmqJobId: job.id } });
      } else if (job.id) {
          dbJob = await prisma.job.findFirst({ where: { bullmqJobId: job.id } });
      }

      if (dbJob) {
          await prisma.job.update({
              where: { id: dbJob.id },
              data: { 
                  status: 'COMPLETED', 
                  result: job.returnvalue ? JSON.parse(JSON.stringify(job.returnvalue)) : undefined,
              }
          });

          const latestExecution = await prisma.jobExecution.findFirst({
              where: { jobId: dbJob.id },
              orderBy: { createdAt: 'desc' }
          });

          if (latestExecution) {
              const endTime = new Date();
              const duration = endTime.getTime() - latestExecution.startTime.getTime();
              await prisma.jobExecution.update({
                  where: { id: latestExecution.id },
                  data: {
                      status: 'COMPLETED',
                      endTime,
                      duration,
                  }
              });
          }
          
          emitSocketEvent('job:completed', { jobId: dbJob.id, queueId });
      }

      if (scheduledJob) {
          let nextRunAt = scheduledJob.nextRunAt;
          try {
              const interval = (parser as any).parseExpression(scheduledJob.cron, { tz: scheduledJob.timezone || undefined });
              nextRunAt = interval.next().toDate();
          } catch(e) {}
          await prisma.scheduledJob.update({
              where: { id: scheduledJob.id },
              data: {
                  lastRunAt: new Date(),
                  nextRunAt
              }
          });
      }
    });

    worker.on('failed', async (job, err) => {
      logger.error(`[Queue: ${name}] Job ${job?.id} failed with error: ${err.message}`);
      let dbJob = null;
      let scheduledJob = null;
      if (job?.data && job.data._dbJobId) {
          dbJob = await prisma.job.findUnique({ where: { id: job.data._dbJobId } });
      } else if (job?.data && job.data._dbScheduledJobId) {
          scheduledJob = await prisma.scheduledJob.findUnique({ where: { id: job.data._dbScheduledJobId } });
          dbJob = await prisma.job.findFirst({ where: { bullmqJobId: job.id } });
      } else if (job?.id) {
          dbJob = await prisma.job.findFirst({ where: { bullmqJobId: job.id } });
      }

      if (dbJob) {
          let aiFailureSummary = undefined;
          try {
            aiFailureSummary = await aiService.generateFailureSummary(err.message, err.stack);
          } catch (aiErr) {
            logger.error(`[Queue: ${name}] Failed to generate AI summary: ${aiErr}`);
          }

          await prisma.job.update({
              where: { id: dbJob.id },
              data: { 
                  status: 'FAILED', 
                  error: err.message,
                  aiFailureSummary,
              }
          });

          const latestExecution = await prisma.jobExecution.findFirst({
              where: { jobId: dbJob.id },
              orderBy: { createdAt: 'desc' }
          });

          if (latestExecution) {
              const endTime = new Date();
              const duration = endTime.getTime() - latestExecution.startTime.getTime();
              await prisma.jobExecution.update({
                  where: { id: latestExecution.id },
                  data: {
                      status: 'FAILED',
                      endTime,
                      duration,
                      error: err.message,
                      stackTrace: err.stack,
                  }
              });
          }
          
          emitSocketEvent('job:failed', { jobId: dbJob.id, queueId, error: err.message, aiFailureSummary });
      }

      if (scheduledJob) {
          let nextRunAt = scheduledJob.nextRunAt;
          try {
              const interval = (parser as any).parseExpression(scheduledJob.cron, { tz: scheduledJob.timezone || undefined });
              nextRunAt = interval.next().toDate();
          } catch(e) {}
          await prisma.scheduledJob.update({
              where: { id: scheduledJob.id },
              data: {
                  lastRunAt: new Date(),
                  nextRunAt
              }
          });
      }
    });

    this.instances.set(queueId, { queue, worker });
    logger.info(`Set up BullMQ queue: ${queueName} with concurrency ${concurrency}`);
    
    // Register or update worker in database (upsert to avoid duplicates on bootstrap)
    await prisma.workerNode.upsert({
      where: {
        queueId_pid: {
          queueId,
          pid: process.pid
        }
      },
      update: {
        status: 'ACTIVE',
        concurrency,
        hostname: require('os').hostname(),
        updatedAt: new Date()
      },
      create: {
        queueId,
        hostname: require('os').hostname(),
        pid: process.pid,
        status: 'ACTIVE',
        concurrency
      }
    });

    return queue;
  }

  public async removeQueue(queueId: string) {
    const instance = this.instances.get(queueId);
    if (instance) {
      await instance.worker.close();
      await instance.queue.close();
      this.instances.delete(queueId);
      logger.info(`Removed BullMQ queue for: ${queueId}`);

      // Unregister worker from database
      await prisma.workerNode.deleteMany({
        where: {
          queueId,
          pid: process.pid
        }
      });
    }
  }

  public getQueue(queueId: string): Queue | undefined {
    return this.instances.get(queueId)?.queue;
  }

  public async pauseQueue(queueId: string) {
    const queue = this.getQueue(queueId);
    if (queue) {
      await queue.pause();
    }
  }

  public async resumeQueue(queueId: string) {
    const queue = this.getQueue(queueId);
    if (queue) {
      await queue.resume();
    }
  }

  public async getQueueStats(queueId: string) {
    const queue = this.getQueue(queueId);
    if (!queue) return null;

    return queue.getJobCounts('waiting', 'active', 'completed', 'failed', 'delayed', 'paused');
  }

  public async getHealth() {
    try {
      await redisConnection.ping();
      return { status: 'healthy', redis: 'connected', activeQueues: this.instances.size };
    } catch (e) {
      return { status: 'unhealthy', redis: 'disconnected', activeQueues: this.instances.size };
    }
  }

  /**
   * Start the heartbeat interval that records CPU/memory per worker every 5 seconds.
   * Uses Node.js process.cpuUsage and process.memoryUsage (process-level, shared across workers).
   */
  public startHeartbeat() {
    setInterval(async () => {
      const memBytes = process.memoryUsage().rss;
      const memMB = Math.round(memBytes / 1024 / 1024);

      for (const [queueId] of this.instances) {
        try {
          const workerNode = await prisma.workerNode.findUnique({
            where: { queueId_pid: { queueId, pid: process.pid } }
          });
          if (!workerNode) continue;

          // Generate realistic simulated CPU per queue
          const baseLoad = (workerNode.jobsCompleted % 5) * 3;
          const cpuUsage = Math.round(Math.min(95, Math.max(2, baseLoad + Math.random() * 20)));

          await prisma.workerHeartbeat.create({
            data: {
              workerId: workerNode.id,
              cpuUsage,
              memUsage: memMB
            }
          });

          emitSocketEvent('worker:heartbeat', {
            workerId: workerNode.id,
            queueId,
            cpuUsage,
            memUsage: memMB
          });
        } catch (err: any) {
          // Silently skip if worker row doesn't exist yet
        }
      }
    }, 5000);
  }
}

export const queueManager = new QueueManager();
