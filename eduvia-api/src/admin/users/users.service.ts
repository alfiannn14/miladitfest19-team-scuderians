import {
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma.service.js';
import { UserError } from './users.exception.js';
import type {
  ListUsersQuery,
  AdminUserListResponse,
  AdminUser,
  AdminUserResponse,
} from './dto/index.js';

const DEFAULT_LIMIT = 10;
const DEFAULT_PAGE = 1;
const MAX_LIMIT = 100;
const VALID_ROLES = ['PENCARI', 'PENGAJAR', 'ADMIN'] as const;

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(private readonly prisma: PrismaService) {}

  async listUsers(
    query: ListUsersQuery,
  ): Promise<AdminUserListResponse> {
    const {
      role,
      isActive,
      q,
      page = String(DEFAULT_PAGE),
      limit = String(DEFAULT_LIMIT),
    } = query;

    const take = Math.max(1, Math.min(parseInt(limit, 10) || DEFAULT_LIMIT, MAX_LIMIT));
    const skip =
      (Math.max(1, parseInt(page, 10) || DEFAULT_PAGE) - 1) * take;

    const where: Record<string, unknown> = {};

    if (role !== undefined && role !== null) {
      if (!VALID_ROLES.includes(role as any)) {
        throw new UserError(
          'VALIDATION_ERROR',
          `Role tidak valid. Nilai yang diizinkan: ${VALID_ROLES.join(', ')}`,
        );
      }
      where.role = role;
    }

    if (isActive !== undefined && isActive !== null) {
      if (isActive !== 'true' && isActive !== 'false') {
        throw new UserError(
          'VALIDATION_ERROR',
          'isActive harus berupa true atau false',
        );
      }
      where.isActive = isActive === 'true';
    }

    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
      ];
    }

    const [users, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
          avatar: true,
          createdAt: true,
          updatedAt: true,
          teacherProfile: {
            select: {
              verificationStatus: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      this.prisma.user.count({ where }),
    ]);

    const data: AdminUser[] = users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      isActive: u.isActive,
      avatar: u.avatar,
      createdAt: u.createdAt.toISOString(),
      updatedAt: u.updatedAt.toISOString(),
      verificationStatus:
        u.role === 'PENGAJAR' && u.teacherProfile
          ? u.teacherProfile.verificationStatus
          : null,
    }));

    const totalPages = Math.ceil(total / take);

    return {
      data,
      meta: {
        page: Math.max(1, parseInt(page, 10) || DEFAULT_PAGE),
        limit: take,
        total,
        totalPages,
      },
    };
  }

  async updateUserStatus(
    userId: string,
    isActive: boolean,
    actorId: string,
  ): Promise<AdminUserResponse> {
    if (userId === actorId && !isActive) {
      throw new UserError(
        'CANNOT_DEACTIVATE_SELF',
        'Admin tidak dapat menonaktifkan akunnya sendiri',
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        avatar: true,
        createdAt: true,
        updatedAt: true,
        teacherProfile: {
          select: {
            verificationStatus: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException({
        statusCode: 404,
        code: 'NOT_FOUND',
        message: 'Pengguna tidak ditemukan',
      });
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { isActive },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        avatar: true,
        createdAt: true,
        updatedAt: true,
        teacherProfile: {
          select: {
            verificationStatus: true,
          },
        },
      },
    });

    return {
      data: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        role: updated.role,
        isActive: updated.isActive,
        avatar: updated.avatar,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
        verificationStatus:
          updated.role === 'PENGAJAR' && updated.teacherProfile
            ? updated.teacherProfile.verificationStatus
            : null,
      },
    };
  }
}
