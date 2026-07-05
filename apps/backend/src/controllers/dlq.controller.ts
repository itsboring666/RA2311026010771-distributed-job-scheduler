import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class DLQController {
  async getDeadLetterJobs(req: Request, res: Response) {
    try {
      const projectId = req.params.projectId;

      const dlqJobs = await prisma.deadLetterJob.findMany({
        where: {
          job: {
            queue: {
              projectId
            }
          }
        },
        include: {
          job: {
            select: { 
              id: true,
              type: true,
              queue: {
                select: { name: true }
              }
            }
          }
        },
        orderBy: { failedAt: 'desc' }
      });

      res.status(200).json({ status: 'success', data: dlqJobs });
    } catch (error: any) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  }
}
