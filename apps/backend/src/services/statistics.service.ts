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

    // 3. Total jobs count & success rate
    const totalJobs = statusGroups.reduce((acc, g) => acc + g._count.id, 0);
    const completedJobs = statusGroups.find(g => g.status === 'COMPLETED')?._count.id || 0;
    const failedJobs = statusGroups.find(g => g.status === 'FAILED')?._count.id || 0;
    const successRate = totalJobs > 0 ? parseFloat(((completedJobs / totalJobs) * 100).toFixed(2)) : 100;

    // 4. Active workers
    const activeWorkers = await prisma.workerNode.count({
      where: {
        status: 'ACTIVE',
        queue: { projectId }
      }
    });

    // 5. Average execution duration (from JobExecution)
    const executions = await prisma.jobExecution.findMany({
      where: {
        job: { queue: { projectId } },
        duration: { not: null }
      },
      select: { duration: true },
      take: 100,
      orderBy: { createdAt: 'desc' }
    });
    const avgDurationMs = executions.length > 0
      ? Math.round(executions.reduce((a, e) => a + (e.duration || 0), 0) / executions.length)
      : null;

    // 6. Jobs per day for last 7 days (for the chart)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const recentJobs = await prisma.job.findMany({
      where: {
        queue: { projectId },
        createdAt: { gte: sevenDaysAgo }
      },
      select: { createdAt: true }
    });

    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const chartMap: Record<string, number> = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = dayNames[d.getDay()];
      chartMap[key] = 0;
    }
    for (const job of recentJobs) {
      const key = dayNames[job.createdAt.getDay()];
      if (key in chartMap) chartMap[key]++;
    }
    const chartData = Object.entries(chartMap).map(([name, total]) => ({ name, total }));

    // 7. Recent failures
    const recentFailures = await prisma.job.findMany({
      where: {
        queue: { projectId },
        status: 'FAILED'
      },
      select: {
        id: true,
        type: true,
        error: true,
        updatedAt: true,
        queue: { select: { name: true } }
      },
      orderBy: { updatedAt: 'desc' },
      take: 5
    });

    return {
      statusData,
      queueData,
      totalJobs,
      completedJobs,
      failedJobs,
      successRate,
      activeWorkers,
      avgDurationMs,
      chartData,
      recentFailures
    };
  }
}
