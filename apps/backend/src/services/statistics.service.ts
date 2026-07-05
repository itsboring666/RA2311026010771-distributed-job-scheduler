import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class StatisticsService {
  async getOrganizationStatistics(organizationId: string) {
    const totalProjects = await prisma.project.count({
      where: { organizationId, deletedAt: null },
    });

    const totalMembers = await prisma.organizationMember.count({
      where: { organizationId },
    });

    // Date calculations for current month
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const projectsCreatedThisMonth = await prisma.project.count({
      where: {
        organizationId,
        deletedAt: null,
        createdAt: {
          gte: startOfMonth,
        },
      },
    });

    return {
      totalProjects,
      totalMembers,
      projectsCreatedThisMonth,
    };
  }

  async getProjectStatistics(projectId: string) {
    // 1. Job status distribution
    const statusGroups = await prisma.job.groupBy({
      by: ['status'],
      where: {
        queue: {
          projectId
        }
      },
      _count: {
        id: true
      }
    });

    const statusData = statusGroups.map(g => ({
      name: g.status.charAt(0) + g.status.slice(1).toLowerCase(),
      value: g._count.id
    }));

    // 2. Queue volume
    const queues = await prisma.projectQueue.findMany({
      where: { projectId },
      select: {
        name: true,
        _count: {
          select: { jobs: true }
        }
      }
    });

    const queueData = queues.map(q => ({
      name: q.name,
      jobs: q._count.jobs
    }));

    return {
      statusData,
      queueData
    };
  }
}
