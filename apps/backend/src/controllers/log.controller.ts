import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class LogController {
  async getExecutionLogs(req: Request, res: Response) {
    try {
      const projectId = req.params.projectId;

      const logs = await prisma.jobLog.findMany({
        where: {
          execution: {
            job: {
              queue: {
                projectId
              }
            }
          }
        },
        include: {
          execution: {
            select: { 
              workerId: true,
              job: {
                select: { id: true }
              }
            }
          }
        },
        orderBy: { timestamp: 'desc' },
        take: 100 // Limit to recent 100 logs
      });

      res.status(200).json({ status: 'success', data: logs });
    } catch (error: any) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  }
}
