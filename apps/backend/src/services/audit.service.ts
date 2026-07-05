import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class AuditService {
  /**
   * Log an action to the AuditLog table
   */
  async logAction(
    organizationId: string,
    userId: string,
    action: string,
    resourceType?: string,
    resourceId?: string,
    details?: any
  ) {
    try {
      await prisma.auditLog.create({
        data: {
          organizationId,
          userId,
          action,
          resourceType,
          resourceId,
          details: details ? JSON.parse(JSON.stringify(details)) : null,
        },
      });
    } catch (error) {
      // In a real production system, you wouldn't want an audit log failure to bring down the request,
      // so we catch and log it using our logger.
      console.error('Failed to write audit log', error);
    }
  }

  /**
   * Get audit logs for an organization
   */
  async getAuditLogs(organizationId: string, page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where: { organizationId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: { id: true, email: true },
          },
        },
      }),
      prisma.auditLog.count({ where: { organizationId } }),
    ]);

    return {
      data: logs,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
