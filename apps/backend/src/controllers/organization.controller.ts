import { Request, Response } from 'express';
import { OrganizationService } from '../services/organization.service';

const organizationService = new OrganizationService();

export class OrganizationController {
  async createOrganization(req: Request, res: Response) {
    try {
      const { name } = req.body;
      const userId = req.user!.userId; // Assumes authMiddleware has run
      
      const org = await organizationService.createOrganization(name, userId);
      res.status(201).json({ status: 'success', data: org });
    } catch (error: any) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async getOrganizations(req: Request, res: Response) {
    try {
      const userId = req.user!.userId;
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;
      const search = req.query.search as string;

      const result = await organizationService.getOrganizations(userId, page, limit, search);
      res.status(200).json({ status: 'success', ...result });
    } catch (error: any) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async getOrganizationDetails(req: Request, res: Response) {
    try {
      const orgId = req.params.orgId;
      const org = await organizationService.getOrganizationDetails(orgId);
      res.status(200).json({ status: 'success', data: org });
    } catch (error: any) {
      if (error.message === 'Organization not found') {
        return res.status(404).json({ status: 'error', message: error.message });
      }
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async deleteOrganization(req: Request, res: Response) {
    try {
      const orgId = req.params.orgId;
      await organizationService.deleteOrganization(orgId);
      res.status(200).json({ status: 'success', message: 'Organization deleted successfully' });
    } catch (error: any) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async addMember(req: Request, res: Response) {
    try {
      const orgId = req.params.orgId;
      const { email, role } = req.body;
      const member = await organizationService.addMember(orgId, email, role);
      res.status(201).json({ status: 'success', data: member });
    } catch (error: any) {
      if (error.message === 'User not found' || error.message === 'User is already a member of this organization') {
        return res.status(400).json({ status: 'error', message: error.message });
      }
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async updateMemberRole(req: Request, res: Response) {
    try {
      const orgId = req.params.orgId;
      const memberUserId = req.params.userId;
      const { role } = req.body;

      const member = await organizationService.updateMemberRole(orgId, memberUserId, role);
      res.status(200).json({ status: 'success', data: member });
    } catch (error: any) {
      if (error.message === 'Member not found in organization') {
        return res.status(404).json({ status: 'error', message: error.message });
      }
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async removeMember(req: Request, res: Response) {
    try {
      const orgId = req.params.orgId;
      const memberUserId = req.params.userId;

      await organizationService.removeMember(orgId, memberUserId);
      res.status(200).json({ status: 'success', message: 'Member removed successfully' });
    } catch (error: any) {
      if (error.message === 'Member not found in organization') {
        return res.status(404).json({ status: 'error', message: error.message });
      }
      if (error.message === 'Cannot remove the last owner of the organization') {
        return res.status(400).json({ status: 'error', message: error.message });
      }
      res.status(500).json({ status: 'error', message: error.message });
    }
  }
}
