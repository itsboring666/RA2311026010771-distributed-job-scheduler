import { Request, Response } from 'express';
import { ProjectService } from '../services/project.service';

const projectService = new ProjectService();

export class ProjectController {
  async createProject(req: Request, res: Response) {
    try {
      const { name, description } = req.body;
      const userId = req.user!.userId;
      const orgId = req.params.orgId;
      
      const project = await projectService.createProject(orgId, userId, name, description);
      res.status(201).json({ status: 'success', data: project });
    } catch (error: any) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async getProjects(req: Request, res: Response) {
    try {
      const userId = req.user!.userId;
      const orgId = req.params.orgId;
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;
      const search = req.query.search as string;

      const result = await projectService.getProjects(orgId, userId, page, limit, search);
      res.status(200).json({ status: 'success', ...result });
    } catch (error: any) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async getProjectDetails(req: Request, res: Response) {
    try {
      const projectId = req.params.projectId;
      const project = await projectService.getProjectDetails(projectId);
      res.status(200).json({ status: 'success', data: project });
    } catch (error: any) {
      if (error.message === 'Project not found') {
        return res.status(404).json({ status: 'error', message: error.message });
      }
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async updateProject(req: Request, res: Response) {
    try {
      const projectId = req.params.projectId;
      const orgId = req.params.orgId;
      const userId = req.user!.userId;
      const { name, description } = req.body;

      const project = await projectService.updateProject(projectId, orgId, userId, { name, description });
      res.status(200).json({ status: 'success', data: project });
    } catch (error: any) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async deleteProject(req: Request, res: Response) {
    try {
      const projectId = req.params.projectId;
      const orgId = req.params.orgId;
      const userId = req.user!.userId;

      await projectService.deleteProject(projectId, orgId, userId);
      res.status(200).json({ status: 'success', message: 'Project deleted successfully' });
    } catch (error: any) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async addMember(req: Request, res: Response) {
    try {
      const projectId = req.params.projectId;
      const orgId = req.params.orgId;
      const requestingUserId = req.user!.userId;
      const { email, role } = req.body;
      
      const member = await projectService.addMember(projectId, orgId, requestingUserId, email, role);
      res.status(201).json({ status: 'success', data: member });
    } catch (error: any) {
      if (error.message.includes('not found') || error.message.includes('already a member') || error.message.includes('must be a member of the organization')) {
        return res.status(400).json({ status: 'error', message: error.message });
      }
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async updateMemberRole(req: Request, res: Response) {
    try {
      const projectId = req.params.projectId;
      const orgId = req.params.orgId;
      const requestingUserId = req.user!.userId;
      const memberUserId = req.params.userId;
      const { role } = req.body;

      const member = await projectService.updateMemberRole(projectId, orgId, requestingUserId, memberUserId, role);
      res.status(200).json({ status: 'success', data: member });
    } catch (error: any) {
      if (error.message === 'Member not found in project') {
        return res.status(404).json({ status: 'error', message: error.message });
      }
      res.status(500).json({ status: 'error', message: error.message });
    }
  }

  async removeMember(req: Request, res: Response) {
    try {
      const projectId = req.params.projectId;
      const orgId = req.params.orgId;
      const requestingUserId = req.user!.userId;
      const memberUserId = req.params.userId;

      await projectService.removeMember(projectId, orgId, requestingUserId, memberUserId);
      res.status(200).json({ status: 'success', message: 'Member removed successfully' });
    } catch (error: any) {
      if (error.message === 'Member not found in project') {
        return res.status(404).json({ status: 'error', message: error.message });
      }
      if (error.message === 'Cannot remove the last owner of the project') {
        return res.status(400).json({ status: 'error', message: error.message });
      }
      res.status(500).json({ status: 'error', message: error.message });
    }
  }
}
