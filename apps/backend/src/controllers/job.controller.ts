import { Request, Response } from 'express';
import { JobService } from '../services/job.service';

const jobService = new JobService();

export class JobController {
  async createJob(req: Request, res: Response) {
    try {
      const { type, data, priority, delay, cron, tags, metadata, dependencies } = req.body;
      const queueId = req.params.queueId;
      const projectId = req.params.projectId;

      const job = await jobService.createJob(queueId, projectId, {
        type,
        data,
        priority,
        delay,
        cron,
        tags,
        metadata,
        dependencies,
      });

      res.status(201).json({ status: 'success', data: job });
    } catch (error: any) {
      if (error.message.includes('not active')) {
          return res.status(400).json({ status: 'error', message: error.message });
      }
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async createBatchJobs(req: Request, res: Response) {
    try {
      const { jobs } = req.body;
      const queueId = req.params.queueId;
      const projectId = req.params.projectId;

      const createdJobs = await jobService.createBatchJobs(queueId, projectId, jobs);
      res.status(201).json({ status: 'success', data: createdJobs });
    } catch (error: any) {
      if (error.message.includes('not active')) {
          return res.status(400).json({ status: 'error', message: error.message });
      }
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async getJobs(req: Request, res: Response) {
    try {
      const queueId = req.params.queueId;
      const projectId = req.params.projectId;
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;
      const status = req.query.status as string;
      const type = req.query.type as string;
      const tags = req.query.tags as string;

      const result = await jobService.getJobs(queueId, projectId, { page, limit, status, type, tags });
      res.status(200).json({ status: 'success', ...result });
    } catch (error: any) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  /**
   * Search jobs with query string, supports pagination.
   */
  async searchJobs(req: Request, res: Response) {
    try {
      const queueId = req.params.queueId;
      const projectId = req.params.projectId;
      const q = req.query.q as string;
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;

      const result = await jobService.searchJobs(queueId, projectId, { q, page, limit });
      res.status(200).json({ status: 'success', ...result });
    } catch (error: any) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async getJobDetails(req: Request, res: Response) {
    try {
      const jobId = req.params.jobId;
      const queueId = req.params.queueId;
      const projectId = req.params.projectId;

      const job = await jobService.getJobDetails(jobId, queueId, projectId);
      res.status(200).json({ status: 'success', data: job });
    } catch (error: any) {
      if (error.message === 'Job not found') {
        return res.status(404).json({ status: 'error', message: error.message });
      }
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async cancelJob(req: Request, res: Response) {
    try {
      const jobId = req.params.jobId;
      const queueId = req.params.queueId;
      const projectId = req.params.projectId;

      const job = await jobService.cancelJob(jobId, queueId, projectId);
      res.status(200).json({ status: 'success', data: job });
    } catch (error: any) {
      if (error.message === 'Job not found') {
        return res.status(404).json({ status: 'error', message: error.message });
      }
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async retryJob(req: Request, res: Response) {
    try {
      const jobId = req.params.jobId;
      const queueId = req.params.queueId;
      const projectId = req.params.projectId;

      const job = await jobService.retryJob(jobId, queueId, projectId);
      res.status(200).json({ status: 'success', data: job });
    } catch (error: any) {
      if (error.message === 'Job not found') {
        return res.status(404).json({ status: 'error', message: error.message });
      }
      if (error.message === 'Only failed jobs can be retried') {
          return res.status(400).json({ status: 'error', message: error.message });
      }
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async getJobExecutions(req: Request, res: Response) {
    try {
      const jobId = req.params.jobId;
      const queueId = req.params.queueId;
      const projectId = req.params.projectId;

      const executions = await jobService.getJobExecutions(jobId, queueId, projectId);
      res.status(200).json({ status: 'success', data: executions });
    } catch (error: any) {
      if (error.message === 'Job not found') {
        return res.status(404).json({ status: 'error', message: error.message });
      }
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async getScheduledJobs(req: Request, res: Response) {
    try {
      const queueId = req.params.queueId;
      const projectId = req.params.projectId;
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;

      const result = await jobService.getScheduledJobs(queueId, projectId, page, limit);
      res.status(200).json({ status: 'success', ...result });
    } catch (error: any) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async pauseScheduledJob(req: Request, res: Response) {
    try {
      const jobId = req.params.jobId;
      const queueId = req.params.queueId;
      const projectId = req.params.projectId;

      const job = await jobService.pauseScheduledJob(jobId, queueId, projectId);
      res.status(200).json({ status: 'success', data: job });
    } catch (error: any) {
      if (error.message === 'Scheduled job not found') {
        return res.status(404).json({ status: 'error', message: error.message });
      }
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async resumeScheduledJob(req: Request, res: Response) {
    try {
      const jobId = req.params.jobId;
      const queueId = req.params.queueId;
      const projectId = req.params.projectId;

      const job = await jobService.resumeScheduledJob(jobId, queueId, projectId);
      res.status(200).json({ status: 'success', data: job });
    } catch (error: any) {
      if (error.message === 'Scheduled job not found') {
        return res.status(404).json({ status: 'error', message: error.message });
      }
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async recoverMissedJobs(req: Request, res: Response) {
    try {
      const queueId = req.params.queueId;
      const projectId = req.params.projectId;

      const result = await jobService.recoverMissedJobs(queueId, projectId);
      res.status(200).json({ status: 'success', data: result });
    } catch (error: any) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  }
}
