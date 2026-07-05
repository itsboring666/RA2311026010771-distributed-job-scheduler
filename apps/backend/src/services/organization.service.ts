import { PrismaClient, OrgRole } from '@prisma/client';

const prisma = new PrismaClient();

export class OrganizationService {
  async createOrganization(name: string, userId: string) {
    return prisma.$transaction(async (tx) => {
      const org = await tx.organization.create({
        data: {
          name,
        },
      });

      await tx.organizationMember.create({
        data: {
          organizationId: org.id,
          userId,
          role: 'OWNER',
        },
      });

      return org;
    });
  }

  async getOrganizations(userId: string, page: number = 1, limit: number = 10, search?: string) {
    const skip = (page - 1) * limit;

    const whereClause: any = {
      members: {
        some: {
          userId,
        },
      },
      deletedAt: null, // Don't return soft deleted orgs
    };

    if (search) {
      whereClause.name = {
        contains: search,
        mode: 'insensitive',
      };
    }

    const [organizations, total] = await Promise.all([
      prisma.organization.findMany({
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
      prisma.organization.count({ where: whereClause }),
    ]);

    return {
      data: organizations.map(org => ({
        ...org,
        myRole: org.members[0]?.role,
        members: undefined, // Hide the raw members array
      })),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getOrganizationDetails(orgId: string) {
    const org = await prisma.organization.findUnique({
      where: { id: orgId, deletedAt: null },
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

    if (!org) {
      throw new Error('Organization not found');
    }

    return org;
  }

  async deleteOrganization(orgId: string) {
    // Soft delete
    return prisma.organization.update({
      where: { id: orgId },
      data: { deletedAt: new Date() },
    });
  }

  async addMember(orgId: string, email: string, role: OrgRole = 'MEMBER') {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new Error('User not found');
    }

    const existingMember = await prisma.organizationMember.findUnique({
      where: {
        userId_organizationId: {
          userId: user.id,
          organizationId: orgId,
        },
      },
    });

    if (existingMember) {
      throw new Error('User is already a member of this organization');
    }

    return prisma.organizationMember.create({
      data: {
        userId: user.id,
        organizationId: orgId,
        role,
      },
    });
  }

  async updateMemberRole(orgId: string, memberUserId: string, newRole: OrgRole) {
    const membership = await prisma.organizationMember.findUnique({
      where: {
        userId_organizationId: {
          userId: memberUserId,
          organizationId: orgId,
        },
      },
    });

    if (!membership) {
      throw new Error('Member not found in organization');
    }

    return prisma.organizationMember.update({
      where: { id: membership.id },
      data: { role: newRole },
    });
  }

  async removeMember(orgId: string, memberUserId: string) {
    const membership = await prisma.organizationMember.findUnique({
      where: {
        userId_organizationId: {
          userId: memberUserId,
          organizationId: orgId,
        },
      },
    });

    if (!membership) {
      throw new Error('Member not found in organization');
    }

    if (membership.role === 'OWNER') {
        const ownerCount = await prisma.organizationMember.count({
            where: { organizationId: orgId, role: 'OWNER' }
        });
        if (ownerCount <= 1) {
            throw new Error('Cannot remove the last owner of the organization');
        }
    }

    return prisma.organizationMember.delete({
      where: { id: membership.id },
    });
  }
}
