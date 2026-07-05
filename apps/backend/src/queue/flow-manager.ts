import { FlowProducer } from 'bullmq';
import IORedis from 'ioredis';
import { logger } from '../logger';

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
const redisConnection = new IORedis(redisUrl, { maxRetriesPerRequest: null });

class FlowManager {
  private flowProducer: FlowProducer;

  constructor() {
    this.flowProducer = new FlowProducer({ connection: redisConnection as any });
  }

  /**
   * Adds a job with children dependencies.
   * The parent job will not be executed until all children are completed.
   */
  public async addFlow(parentJob: any, childrenJobs: any[]) {
    logger.info(`[FlowManager] Adding flow with parent ${parentJob.name} and ${childrenJobs.length} children`);
    
    const flow = await this.flowProducer.add({
      name: parentJob.name,
      queueName: parentJob.queueName,
      data: parentJob.data,
      opts: parentJob.opts,
      children: childrenJobs.map(child => ({
        name: child.name,
        queueName: child.queueName,
        data: child.data,
        opts: child.opts,
      })),
    });

    return flow;
  }
}

export const flowManager = new FlowManager();
