import { Request, Response, NextFunction } from 'express';
import { PrismaClient, ProjectRole } from '@prisma/client';

const prisma = new PrismaClient();

export const projectRoleMiddleware = (allowedRoles: ProjectRole[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.userId;
      const projectId = req.params.projectId;

      if (!userId) {
        return res.status(401).json({ status: 'error', message: 'Unauthorized' });
      }

      if (!projectId) {
        return res.status(400).json({ status: 'error', message: 'Project ID is required' });
      }

      const membership = await prisma.projectMember.findUnique({
        where: {
          userId_projectId: {
            userId,
            projectId,
          },
        },
      });

      if (!membership) {
        return res.status(403).json({ status: 'error', message: 'You are not a member of this project' });
      }

      if (!allowedRoles.includes(membership.role)) {
        return res.status(403).json({ status: 'error', message: 'Insufficient project permissions' });
      }

      // Optional: attach the membership to the request for downstream use
      (req as any).projectMembership = membership;

      next();
    } catch (error) {
      next(error);
    }
  };
};
