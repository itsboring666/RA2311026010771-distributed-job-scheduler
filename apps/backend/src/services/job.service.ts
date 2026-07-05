import { PrismaClient } from '@prisma/client';
import { queueManager } from '../queue/queue-manager';
import { flowManager } from '../queue/flow-manager';
import { JobsOptions } from 'bullmq';
import * as parser from 'cron-parser';

const prisma = new PrismaClient();

export class JobService {
  /**
   * Enqueue a single job
   */
  async createJob(
    queueId: string,
    projectId: string,
    payload: {
      type: string;
      data: any;
      priority?: number;
      delay?: number;
      cron?: string;
      timezone?: string;
      tags?: string[];
      metadata?: any;
      dependencies?: any[];
    }
  ) {
    const bQueue = queueManager.getQueue(queueId);
    if (!bQueue) {
      throw new Error('Queue is not active or does not exist');
    }

    // 1. Create DB Job
    let status = 'PENDING';
    if (payload.delay) status = 'DELAYED';
    if (payload.cron) status = 'SCHEDULED'; // Custom status to denote recurring parent

    if (payload.cron) {
      let nextRunAt: Date | null = null;
      try {
        const parseFn = (parser as any).CronExpressionParser?.parse || (parser as any).parseExpression || (parser as any).default?.parseExpression;
        if (!parseFn) throw new Error('Cron parser not found');
        const interval = parseFn(payload.cron, { tz: payload.timezone || 'UTC' });
        nextRunAt = interval.next().toDate();
      } catch (err) {
        console.error("CRON PARSE ERROR", err);
        throw new Error('Invalid cron expression or timezone');
      }

      const scheduledJob = await prisma.scheduledJob.create({
        data: {
          queueId,
          type: payload.type,
          data: payload.data || {},
          cron: payload.cron,
          timezone: payload.timezone || 'UTC',
          nextRunAt,
          isActive: true
        }
      });

      const options: JobsOptions = {
        jobId: `repeat:${scheduledJob.id}`,
        repeat: { pattern: payload.cron, tz: payload.timezone || 'UTC' }
      };
      if (payload.priority) options.priority = payload.priority;

      const jobData = { ...payload.data, _dbScheduledJobId: scheduledJob.id };
      await bQueue.add(payload.type, jobData, options);

      return scheduledJob;
    } else {
      if (payload.delay) status = 'DELAYED';
      const dbJob = await prisma.job.create({
        data: {
          queueId,
          type: payload.type,
          data: payload.data || {},
          priority: payload.priority,
          metadata: payload.metadata || {},
          tags: payload.tags || [],
          status,
        },
      });

      // 2. Add to BullMQ
      const options: JobsOptions = {
        jobId: dbJob.id, // Tie BullMQ Job ID directly to our DB ID
      };

      if (payload.priority) options.priority = payload.priority;
      if (payload.delay) options.delay = payload.delay;

      // Inject dbJobId into payload so worker knows the parent
      const jobData = { ...payload.data, _dbJobId: dbJob.id };

      let bullmqJob;
      if (payload.dependencies && payload.dependencies.length > 0) {
        const children = [];
        for (const childPayload of payload.dependencies) {
          const childDbJob = await prisma.job.create({
            data: {
              queueId,
              type: childPayload.type,
              data: childPayload.data || {},
              status: 'PENDING'
            }
          });
          children.push({
            name: childPayload.type,
            queueName: `project-queue-${queueId}`,
            data: { ...childPayload.data, _dbJobId: childDbJob.id },
            opts: { jobId: childDbJob.id }
          });
        }
        
        const flow = await flowManager.addFlow(
          {
            name: payload.type,
            queueName: `project-queue-${queueId}`,
            data: jobData,
            opts: options
          },
          children
        );
        bullmqJob = flow.job;
      } else {
        bullmqJob = await bQueue.add(payload.type, jobData, options);
      }

      // 3. Update DB with BullMQ reference (though they should be identical now)
      const updated = await prisma.job.update({
        where: { id: dbJob.id },
        data: { bullmqJobId: bullmqJob.id }
      });

      return updated;
    }
  }

  /**
   * Enqueue multiple jobs efficiently
   */
  async createBatchJobs(
    queueId: string,
    projectId: string,
    jobs: Array<{
      type: string;
      data: any;
      priority?: number;
      delay?: number;
      cron?: string;
      tags?: string[];
      metadata?: any;
    }>
  ) {
    const bQueue = queueManager.getQueue(queueId);
    if (!bQueue) {
      throw new Error('Queue is not active or does not exist');
    }

    const createdJobs = [];

    // Due to needing the IDs to match and sending them to BullMQ, we loop
    // In a very high-scale scenario, we'd use createMany and addBulk
    for (const payload of jobs) {
      const job = await this.createJob(queueId, projectId, payload);
      createdJobs.push(job);
    }

    return createdJobs;
  }

  /**
   * Fetch jobs with advanced filtering, pagination, and search
   */
  async getJobs(queueId: string, projectId: string, params: { page?: number; limit?: number; status?: string; type?: string; tags?: string }) {
    const { page = 1, limit = 10, status, type, tags } = params;
    const skip = (page - 1) * limit;

    const whereClause: any = {
      queueId,
      queue: {
        projectId
      }
    };

    if (status) {
      whereClause.status = status;
    }

    if (type) {
      whereClause.type = {
        contains: type,
        mode: 'insensitive'
      };
    }

    if (tags) {
      // Assume tags is a comma-separated string from query
      const tagsArray = tags.split(',').map((t: string) => t.trim());
      whereClause.tags = {
        hasSome: tagsArray
      };
    }

    const [jobs, total] = await Promise.all([
      prisma.job.findMany({
        where: whereClause,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.job.count({ where: whereClause }),
    ]);

    return {
      data: jobs,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getJobDetails(jobId: string, queueId: string, projectId: string) {
    const job = await prisma.job.findUnique({
      where: {
        id: jobId,
        queueId,
      },
    });

    if (!job) {
      throw new Error('Job not found');
    }

    // Optionally fetch live state from BullMQ
    const bQueue = queueManager.getQueue(queueId);
    let bullmqState = null;
    if (bQueue && job.bullmqJobId) {
      const bJob = await bQueue.getJob(job.bullmqJobId);
      if (bJob) {
        bullmqState = await bJob.getState();
      }
    }

    return {
      ...job,
      liveState: bullmqState
    };
  }

  async cancelJob(jobId: string, queueId: string, projectId: string) {
    const job = await prisma.job.findUnique({ where: { id: jobId, queueId } });
    if (!job) throw new Error('Job not found');

    const bQueue = queueManager.getQueue(queueId);
    if (!bQueue) throw new Error('Queue is not active');

    if (job.bullmqJobId) {
      const bJob = await bQueue.getJob(job.bullmqJobId);
      if (bJob) {
        await bJob.remove(); // Removes it completely from BullMQ
      }
    }

    return prisma.job.update({
      where: { id: jobId },
      data: { status: 'CANCELLED' }
    });
  }

  async retryJob(jobId: string, queueId: string, projectId: string) {
    const job = await prisma.job.findUnique({ where: { id: jobId, queueId } });
    if (!job) throw new Error('Job not found');

    if (job.status !== 'FAILED') {
      throw new Error('Only failed jobs can be retried');
    }

    const bQueue = queueManager.getQueue(queueId);
    if (!bQueue) throw new Error('Queue is not active');

    if (job.bullmqJobId) {
      const bJob = await bQueue.getJob(job.bullmqJobId);
      if (bJob) {
        await bJob.retry();
      }
    }

    return prisma.job.update({
      where: { id: jobId },
      data: { status: 'PENDING', error: null }
    });
  }

  async getJobExecutions(jobId: string, queueId: string, projectId: string) {
    const job = await prisma.job.findUnique({
      where: {
        id: jobId,
        queueId,
        queue: {
          projectId
        }
      }
    });

    if (!job) {
      throw new Error('Job not found');
    }

    const executions = await prisma.jobExecution.findMany({
      where: { jobId },
      orderBy: { createdAt: 'desc' }
    });

    return executions;
  }

  async getScheduledJobs(queueId: string, projectId: string, page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;
    const whereClause = {
      queueId,
      queue: { projectId }
    };

    const [jobs, total] = await Promise.all([
      prisma.scheduledJob.findMany({
        where: whereClause,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.scheduledJob.count({ where: whereClause }),
    ]);

    return {
      data: jobs,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  /**
   * Search jobs by a query string (e.g., type or metadata) with pagination.
   * Supports simple case-insensitive substring match on job type.
   */
  async searchJobs(queueId: string, projectId: string, params: { q: string; page?: number; limit?: number }) {
    const { q, page = 1, limit = 10 } = params;
    const skip = (page - 1) * limit;
    const whereClause: any = {
      queueId,
      queue: { projectId },
      OR: [
        { type: { contains: q, mode: 'insensitive' } },
        // Add more fields if needed, e.g., metadata JSON string search (simplified)
      ],
    };
    const [jobs, total] = await Promise.all([
      prisma.job.findMany({
        where: whereClause,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.job.count({ where: whereClause }),
    ]);
    return {
      data: jobs,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async pauseScheduledJob(jobId: string, queueId: string, projectId: string) {
    const job = await prisma.scheduledJob.findUnique({ where: { id: jobId, queueId } });
    if (!job) throw new Error('Scheduled job not found');

    const bQueue = queueManager.getQueue(queueId);
    if (!bQueue) throw new Error('Queue is not active');

    // Remove repeatable job from BullMQ
    const repeatableJobs = await bQueue.getRepeatableJobs();
    const rJob = repeatableJobs.find(rj => rj.id === `repeat:${job.id}`);
    if (rJob) {
      await bQueue.removeRepeatableByKey(rJob.key);
    }

    return prisma.scheduledJob.update({
      where: { id: jobId },
      data: { isActive: false }
    });
  }

  async resumeScheduledJob(jobId: string, queueId: string, projectId: string) {
    const job = await prisma.scheduledJob.findUnique({ where: { id: jobId, queueId } });
    if (!job) throw new Error('Scheduled job not found');

    const bQueue = queueManager.getQueue(queueId);
    if (!bQueue) throw new Error('Queue is not active');

    const options: JobsOptions = {
      jobId: `repeat:${job.id}`,
      repeat: { pattern: job.cron, tz: job.timezone || 'UTC' }
    };

    const jobData = typeof job.data === 'object' && job.data !== null ? job.data : {};
    const payload = { ...jobData, _dbScheduledJobId: job.id };

    await bQueue.add(job.type, payload, options);

    return prisma.scheduledJob.update({
      where: { id: jobId },
      data: { isActive: true }
    });
  }

  async recoverMissedJobs(queueId: string, projectId: string) {
    const bQueue = queueManager.getQueue(queueId);
    if (!bQueue) throw new Error('Queue is not active');

    const missedJobs = await prisma.scheduledJob.findMany({
      where: {
        queueId,
        queue: { projectId },
        isActive: true,
        nextRunAt: { lt: new Date(Date.now() - 5 * 60 * 1000) } // Missed by more than 5 minutes
      }
    });

    const recovered = [];
    for (const job of missedJobs) {
      const jobData = typeof job.data === 'object' && job.data !== null ? job.data : {};
      const payload = { ...jobData, _dbScheduledJobId: job.id, isRecovery: true };
      await bQueue.add(job.type, payload, { priority: 1 }); // High priority
      recovered.push(job.id);

      let nextRunAt = null;
      try {
        const interval = (parser as any).parseExpression(job.cron, { tz: job.timezone || 'UTC' });
        nextRunAt = interval.next().toDate();
      } catch (e) { }

      await prisma.scheduledJob.update({
        where: { id: job.id },
        data: { nextRunAt }
      });
    }

    return { recoveredCount: recovered.length, recoveredJobs: recovered };
  }
}
