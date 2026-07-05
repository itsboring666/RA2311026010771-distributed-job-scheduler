import { Request, Response, NextFunction } from 'express';
import { PrismaClient, OrgRole } from '@prisma/client';

const prisma = new PrismaClient();

export const orgRoleMiddleware = (allowedRoles: OrgRole[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.userId;
      const orgId = req.params.orgId;

      if (!userId) {
        return res.status(401).json({ status: 'error', message: 'Unauthorized' });
      }

      if (!orgId) {
        return res.status(400).json({ status: 'error', message: 'Organization ID is required' });
      }

      const membership = await prisma.organizationMember.findUnique({
        where: {
          userId_organizationId: {
            userId,
            organizationId: orgId,
          },
        },
      });

      if (!membership) {
        return res.status(403).json({ status: 'error', message: 'You are not a member of this organization' });
      }

      if (!allowedRoles.includes(membership.role)) {
        return res.status(403).json({ status: 'error', message: 'Insufficient organization permissions' });
      }

      // Optional: attach the membership to the request for downstream use
      (req as any).orgMembership = membership;

      next();
    } catch (error) {
      next(error);
    }
  };
};
