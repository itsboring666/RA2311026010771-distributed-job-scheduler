import { Request, Response } from 'express';
import { StatisticsService } from '../services/statistics.service';
import { AuditService } from '../services/audit.service';

const statisticsService = new StatisticsService();
const auditService = new AuditService();

export class StatisticsController {
  async getOrganizationStatistics(req: Request, res: Response) {
    try {
      const orgId = req.params.orgId;
      const stats = await statisticsService.getOrganizationStatistics(orgId);
      res.status(200).json({ status: 'success', data: stats });
    } catch (error: any) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async getProjectStatistics(req: Request, res: Response) {
    try {
      const projectId = req.params.projectId;
      const stats = await statisticsService.getProjectStatistics(projectId);
      res.status(200).json({ status: 'success', data: stats });
    } catch (error: any) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async getAuditLogs(req: Request, res: Response) {
    try {
      const orgId = req.params.orgId;
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;

      const result = await auditService.getAuditLogs(orgId, page, limit);
      res.status(200).json({ status: 'success', ...result });
    } catch (error: any) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  }
}
