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
}
