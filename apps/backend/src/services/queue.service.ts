import { PrismaClient } from '@prisma/client';
import { queueManager } from '../queue/queue-manager';
import { AuditService } from './audit.service';

const prisma = new PrismaClient();
const auditService = new AuditService();

export class QueueService {
  async createQueue(projectId: string, organizationId: string, userId: string, data: any) {
    const queue = await prisma.projectQueue.create({
      data: {
        project: { connect: { id: projectId } },
        name: data.name,
        priority: data.priority,
        concurrency: data.concurrency,
        maxAttempts: data.maxAttempts,
        ...(data.retryPolicy ? {
          retryPolicy: {
            create: {
              name: `Policy for ${data.name}`,
              type: data.retryPolicy,
              delay: 1000,
              multiplier: 2.0,
            }
          }
        } : {})
      },
    });

    // Spin up the dynamic BullMQ instance
    await queueManager.setupQueue(queue.id, queue.name, queue.concurrency);

    await auditService.logAction(
      organizationId,
      userId,
      'QUEUE_CREATED',
      'QUEUE',
      queue.id,
      data
    );

    return queue;
  }

  async getQueues(projectId: string, page: number = 1, limit: number = 10, search?: string) {
    const skip = (page - 1) * limit;

    const whereClause: any = {
      projectId,
    };

    if (search) {
      whereClause.name = {
        contains: search,
        mode: 'insensitive',
      };
    }

    const [rawQueues, total] = await Promise.all([
      prisma.projectQueue.findMany({
        where: whereClause,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: { select: { jobs: true } },
          jobs: {
            select: { status: true },
          }
        }
      }),
      prisma.projectQueue.count({ where: whereClause }),
    ]);

    const queues = rawQueues.map(q => {
      const jobStatuses = q.jobs.map(j => j.status);
      return {
        id: q.id,
        projectId: q.projectId,
        name: q.name,
        priority: q.priority,
        concurrency: q.concurrency,
        maxAttempts: q.maxAttempts,
        isPaused: q.isPaused,
        status: q.isPaused ? 'paused' : 'active',
        createdAt: q.createdAt,
        updatedAt: q.updatedAt,
        jobsWaiting: jobStatuses.filter(s => s === 'PENDING').length,
        jobsActive: jobStatuses.filter(s => s === 'ACTIVE').length,
        jobsCompleted: jobStatuses.filter(s => s === 'COMPLETED').length,
        jobsFailed: jobStatuses.filter(s => s === 'FAILED').length,
        totalJobs: q._count.jobs,
      };
    });

    return {
      data: queues,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getQueueDetails(queueId: string, projectId: string) {
    const queue = await prisma.projectQueue.findUnique({
      where: { id: queueId, projectId },
    });

    if (!queue) {
      throw new Error('Queue not found');
    }

    return queue;
  }

  async updateQueue(queueId: string, projectId: string, organizationId: string, userId: string, data: any) {
    const queue = await prisma.projectQueue.update({
      where: { id: queueId, projectId },
      data: {
        priority: data.priority,
        concurrency: data.concurrency,
        maxAttempts: data.maxAttempts,
        ...(data.retryPolicy ? {
          retryPolicy: {
            create: {
              name: `Updated Policy`,
              type: data.retryPolicy,
              delay: 1000,
              multiplier: 2.0,
            }
          }
        } : {})
      },
    });

    // Restart the BullMQ instance with new config if concurrency changed
    if (data.concurrency) {
      await queueManager.setupQueue(queue.id, queue.name, queue.concurrency);
    }

    await auditService.logAction(
      organizationId,
      userId,
      'QUEUE_UPDATED',
      'QUEUE',
      queue.id,
      data
    );

    return queue;
  }

  async pauseQueue(queueId: string, projectId: string, organizationId: string, userId: string) {
    const queue = await prisma.projectQueue.update({
      where: { id: queueId, projectId },
      data: { isPaused: true },
    });

    await queueManager.pauseQueue(queueId);

    await auditService.logAction(
      organizationId,
      userId,
      'QUEUE_PAUSED',
      'QUEUE',
      queue.id
    );

    return queue;
  }

  async resumeQueue(queueId: string, projectId: string, organizationId: string, userId: string) {
    const queue = await prisma.projectQueue.update({
      where: { id: queueId, projectId },
      data: { isPaused: false },
    });

    await queueManager.resumeQueue(queueId);

    await auditService.logAction(
      organizationId,
      userId,
      'QUEUE_RESUMED',
      'QUEUE',
      queue.id
    );

    return queue;
  }

  async getQueueStats(queueId: string, projectId: string) {
    // Verify it exists and belongs to the project
    await this.getQueueDetails(queueId, projectId);

    const stats = await queueManager.getQueueStats(queueId);
    if (!stats) {
      throw new Error('Queue is not active in the task manager');
    }

    return stats;
  }

  async getQueueHealth() {
    return queueManager.getHealth();
  }
}
