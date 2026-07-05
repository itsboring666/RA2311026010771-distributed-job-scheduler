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
          }
        },
        orderBy: { updatedAt: 'desc' }
      });

      res.status(200).json({ status: 'success', data: workers });
    } catch (error: any) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  }
}
