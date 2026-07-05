import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class WorkerController {
  async getWorkersByProject(req: Request, res: Response) {
    try {
      const projectId = req.params.projectId;

      const workers = await prisma.workerNode.findMany({
        where: {
          queue: {
            projectId
          }
        },
        include: {
          queue: {
            select: { name: true }
          },
          heartbeats: {
            orderBy: { timestamp: 'desc' },
            take: 1
          }
        },
        orderBy: { updatedAt: 'desc' }
      });

      // Flatten latest heartbeat into worker object
      const workersWithStats = workers.map(w => {
        const latest = w.heartbeats[0];
        return {
          id: w.id,
          queueId: w.queueId,
          hostname: w.hostname,
          pid: w.pid,
          status: w.status,
          concurrency: w.concurrency,
          jobsCompleted: w.jobsCompleted,
          jobsFailed: w.jobsFailed,
          createdAt: w.createdAt,
          updatedAt: w.updatedAt,
          queue: w.queue,
          cpuUsage: latest?.cpuUsage ?? null,
          memUsage: latest?.memUsage ?? null,
          lastHeartbeat: latest?.timestamp ?? null
        };
      });

      res.status(200).json({ status: 'success', data: workersWithStats });
    } catch (error: any) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  }
}
