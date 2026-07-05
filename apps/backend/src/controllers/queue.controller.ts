import { Request, Response } from 'express';
import { QueueService } from '../services/queue.service';

const queueService = new QueueService();

export class QueueController {
  async createQueue(req: Request, res: Response) {
    try {
      const { name, priority, concurrency, retryPolicy, maxAttempts } = req.body;
      const projectId = req.params.projectId;
      const orgId = req.params.orgId;
      const userId = req.user!.userId;
      
      const queue = await queueService.createQueue(projectId, orgId, userId, {
        name,
        priority,
        concurrency,
        retryPolicy,
        maxAttempts,
      });

      res.status(201).json({ status: 'success', data: queue });
    } catch (error: any) {
      if (error.code === 'P2002') {
         return res.status(400).json({ status: 'error', message: 'A queue with this name already exists in this project' });
      }
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async getQueues(req: Request, res: Response) {
    try {
      const projectId = req.params.projectId;
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;
      const search = req.query.search as string;

      const result = await queueService.getQueues(projectId, page, limit, search);
      res.status(200).json({ status: 'success', ...result });
    } catch (error: any) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async getQueueDetails(req: Request, res: Response) {
    try {
      const queueId = req.params.queueId;
      const projectId = req.params.projectId;
      
      const queue = await queueService.getQueueDetails(queueId, projectId);
      res.status(200).json({ status: 'success', data: queue });
    } catch (error: any) {
      if (error.message === 'Queue not found') {
        return res.status(404).json({ status: 'error', message: error.message });
      }
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async updateQueue(req: Request, res: Response) {
    try {
      const queueId = req.params.queueId;
      const projectId = req.params.projectId;
      const orgId = req.params.orgId;
      const userId = req.user!.userId;
      const { priority, concurrency, retryPolicy, maxAttempts } = req.body;

      const queue = await queueService.updateQueue(queueId, projectId, orgId, userId, {
        priority,
        concurrency,
        retryPolicy,
        maxAttempts,
      });

      res.status(200).json({ status: 'success', data: queue });
    } catch (error: any) {
      if (error.code === 'P2025') {
        return res.status(404).json({ status: 'error', message: 'Queue not found' });
      }
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async pauseQueue(req: Request, res: Response) {
    try {
      const queueId = req.params.queueId;
      const projectId = req.params.projectId;
      const orgId = req.params.orgId;
      const userId = req.user!.userId;

      const queue = await queueService.pauseQueue(queueId, projectId, orgId, userId);
      res.status(200).json({ status: 'success', data: queue });
    } catch (error: any) {
      if (error.code === 'P2025') {
        return res.status(404).json({ status: 'error', message: 'Queue not found' });
      }
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async resumeQueue(req: Request, res: Response) {
    try {
      const queueId = req.params.queueId;
      const projectId = req.params.projectId;
      const orgId = req.params.orgId;
      const userId = req.user!.userId;

      const queue = await queueService.resumeQueue(queueId, projectId, orgId, userId);
      res.status(200).json({ status: 'success', data: queue });
    } catch (error: any) {
      if (error.code === 'P2025') {
        return res.status(404).json({ status: 'error', message: 'Queue not found' });
      }
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async getQueueStats(req: Request, res: Response) {
    try {
      const queueId = req.params.queueId;
      const projectId = req.params.projectId;

      const stats = await queueService.getQueueStats(queueId, projectId);
      res.status(200).json({ status: 'success', data: stats });
    } catch (error: any) {
       if (error.message === 'Queue not found' || error.message === 'Queue is not active in the task manager') {
        return res.status(404).json({ status: 'error', message: error.message });
      }
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async getQueueHealth(req: Request, res: Response) {
    try {
      const health = await queueService.getQueueHealth();
      res.status(200).json({ status: 'success', data: health });
    } catch (error: any) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  }
}
