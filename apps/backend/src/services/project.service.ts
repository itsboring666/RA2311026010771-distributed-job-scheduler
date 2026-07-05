import { PrismaClient, ProjectRole } from '@prisma/client';
import { AuditService } from './audit.service';

const prisma = new PrismaClient();
const auditService = new AuditService();

export class ProjectService {
  async createProject(organizationId: string, userId: string, name: string, description?: string) {
    return prisma.$transaction(async (tx) => {
      const project = await tx.project.create({
        data: {
          name,
          description,
          organizationId,
        },
      });

      await tx.projectMember.create({
        data: {
          projectId: project.id,
          userId,
          role: 'OWNER',
        },
      });

      await auditService.logAction(
        organizationId,
        userId,
        'PROJECT_CREATED',
        'PROJECT',
        project.id,
        { name }
      );

      return project;
    });
  }

  async getProjects(organizationId: string, userId: string, page: number = 1, limit: number = 10, search?: string) {
    const skip = (page - 1) * limit;

    const whereClause: any = {
      organizationId,
      deletedAt: null,
      members: {
        some: {
          userId,
        },
      },
    };

    if (search) {
      whereClause.name = {
        contains: search,
        mode: 'insensitive',
      };
    }

    const [projects, total] = await Promise.all([
      prisma.project.findMany({
        where: whereClause,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          members: {
            where: { userId },
            select: { role: true },
          },
        },
      }),
      prisma.project.count({ where: whereClause }),
    ]);

    return {
      data: projects.map(proj => ({
        ...proj,
        myRole: proj.members[0]?.role,
        members: undefined,
      })),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getProjectDetails(projectId: string) {
    const project = await prisma.project.findUnique({
      where: { id: projectId, deletedAt: null },
      include: {
        members: {
          include: {
            user: {
              select: { id: true, email: true },
            },
          },
        },
      },
    });

    if (!project) {
      throw new Error('Project not found');
    }

    return project;
  }

  async updateProject(projectId: string, organizationId: string, userId: string, data: { name?: string; description?: string }) {
    const updated = await prisma.project.update({
      where: { id: projectId },
      data,
    });

    await auditService.logAction(
      organizationId,
      userId,
      'PROJECT_UPDATED',
      'PROJECT',
      projectId,
      data
    );

    return updated;
  }

  async deleteProject(projectId: string, organizationId: string, userId: string) {
    const deleted = await prisma.project.update({
      where: { id: projectId },
      data: { deletedAt: new Date() },
    });

    await auditService.logAction(
      organizationId,
      userId,
      'PROJECT_DELETED',
      'PROJECT',
      projectId
    );

    return deleted;
  }

  async addMember(projectId: string, organizationId: string, requestingUserId: string, email: string, role: ProjectRole = 'MEMBER') {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new Error('User not found');
    }

    // Verify user is part of the organization
    const orgMember = await prisma.organizationMember.findUnique({
      where: {
        userId_organizationId: {
          userId: user.id,
          organizationId,
        }
      }
    });

    if (!orgMember) {
       throw new Error('User must be a member of the organization to be added to a project');
    }

    const existingMember = await prisma.projectMember.findUnique({
      where: {
        userId_projectId: {
          userId: user.id,
          projectId,
        },
      },
    });

    if (existingMember) {
      throw new Error('User is already a member of this project');
    }

    const member = await prisma.projectMember.create({
      data: {
        userId: user.id,
        projectId,
        role,
      },
    });

    await auditService.logAction(
      organizationId,
      requestingUserId,
      'PROJECT_MEMBER_ADDED',
      'PROJECT_MEMBER',
      member.id,
      { addedUserId: user.id, role }
    );

    return member;
  }

  async updateMemberRole(projectId: string, organizationId: string, requestingUserId: string, memberUserId: string, newRole: ProjectRole) {
    const membership = await prisma.projectMember.findUnique({
      where: {
        userId_projectId: {
          userId: memberUserId,
          projectId,
        },
      },
    });

    if (!membership) {
      throw new Error('Member not found in project');
    }

    const updated = await prisma.projectMember.update({
      where: { id: membership.id },
      data: { role: newRole },
    });

    await auditService.logAction(
      organizationId,
      requestingUserId,
      'PROJECT_MEMBER_ROLE_UPDATED',
      'PROJECT_MEMBER',
      membership.id,
      { memberUserId, oldRole: membership.role, newRole }
    );

    return updated;
  }

  async removeMember(projectId: string, organizationId: string, requestingUserId: string, memberUserId: string) {
    const membership = await prisma.projectMember.findUnique({
      where: {
        userId_projectId: {
          userId: memberUserId,
          projectId,
        },
      },
    });

    if (!membership) {
      throw new Error('Member not found in project');
    }

    if (membership.role === 'OWNER') {
        const ownerCount = await prisma.projectMember.count({
            where: { projectId, role: 'OWNER' }
        });
        if (ownerCount <= 1) {
            throw new Error('Cannot remove the last owner of the project');
        }
    }

    const deleted = await prisma.projectMember.delete({
      where: { id: membership.id },
    });

    await auditService.logAction(
      organizationId,
      requestingUserId,
      'PROJECT_MEMBER_REMOVED',
      'PROJECT_MEMBER',
      membership.id,
      { removedUserId: memberUserId }
    );

    return deleted;
  }
}
