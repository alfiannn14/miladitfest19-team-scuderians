import { Test } from '@nestjs/testing';
import { HttpStatus } from '@nestjs/common';
import { UsersService } from './users.service.js';
import { PrismaService } from '../../prisma.service.js';

const now = new Date('2026-12-05T08:00:00+07:00');

const user = {
  id: 'u_1',
  name: 'Budi Setiawan',
  email: 'budi@mail.com',
  role: 'PENGAJAR',
  isActive: true,
  avatar: null,
  createdAt: now,
  updatedAt: now,
  teacherProfile: {
    verificationStatus: 'TERVERIFIKASI',
  },
};

function makePrisma(overrides: any = {}) {
  const prisma = {
    user: {
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      ...overrides.user,
    },
    $transaction: vi.fn(async (arg: any) => {
      if (Array.isArray(arg)) {
        return Promise.all(arg);
      }
      return arg(prisma);
    }),
    ...overrides,
  };
  return { prisma, user };
}

describe('UsersService', () => {
  let service: any;
  let prisma: any;

  beforeEach(async () => {
    const { prisma: p } = makePrisma();
    prisma = p;
    const module = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: p },
      ],
    }).compile();
    service = module.get(UsersService);
  });

  it('mengembalikan daftar pengguna dengan pagination', async () => {
    prisma.user.findMany.mockResolvedValue([user]);
    prisma.user.count.mockResolvedValue(1);

    const result = await service.listUsers({});

    expect(result.data).toHaveLength(1);
    expect(result.data[0].id).toBe('u_1');
    expect(result.data[0].name).toBe('Budi Setiawan');
    expect(result.data[0].role).toBe('PENGAJAR');
    expect(result.data[0].verificationStatus).toBe('TERVERIFIKASI');
    expect(result.meta).toEqual({ page: 1, limit: 10, total: 1, totalPages: 1 });
    expect(prisma.user.findMany).toHaveBeenCalledWith({
      where: {},
      select: {
        id: true, name: true, email: true, role: true,
        isActive: true, avatar: true, createdAt: true, updatedAt: true,
        teacherProfile: { select: { verificationStatus: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: 0,
      take: 10,
    });
  });

  it('mengfilter berdasarkan role, isActive, dan q', async () => {
    prisma.user.findMany.mockResolvedValue([]);
    prisma.user.count.mockResolvedValue(0);

    await service.listUsers({
      role: 'PENCARI',
      isActive: 'true',
      q: 'budi',
      page: '2',
      limit: '5',
    });

    expect(prisma.user.findMany).toHaveBeenCalledWith({
      where: {
        role: 'PENCARI',
        isActive: true,
        OR: [
          { name: { contains: 'budi', mode: 'insensitive' } },
          { email: { contains: 'budi', mode: 'insensitive' } },
        ],
      },
      select: {
        id: true, name: true, email: true, role: true,
        isActive: true, avatar: true, createdAt: true, updatedAt: true,
        teacherProfile: { select: { verificationStatus: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: 5,
      take: 5,
    });
  });

  it('melempar VALIDATION_ERROR saat role tidak valid', async () => {
    await expect(service.listUsers({ role: 'SUPER_ADMIN' as any })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      status: HttpStatus.UNPROCESSABLE_ENTITY,
    });
  });

  it('melempar VALIDATION_ERROR saat isActive tidak valid', async () => {
    await expect(service.listUsers({ isActive: 'maybe' as any })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      status: HttpStatus.UNPROCESSABLE_ENTITY,
    });
  });

  it('mengupdate status pengguna dan mengembalikan detail', async () => {
    prisma.user.findUnique.mockResolvedValue(user);
    const updated = { ...user, isActive: false };
    prisma.user.update.mockResolvedValue(updated);

    const result = await service.updateUserStatus('u_1', false, 'admin_1');

    expect(result.data.id).toBe('u_1');
    expect(result.data.isActive).toBe(false);
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'u_1' },
      data: { isActive: false },
      select: {
        id: true, name: true, email: true, role: true,
        isActive: true, avatar: true, createdAt: true, updatedAt: true,
        teacherProfile: { select: { verificationStatus: true } },
      },
    });
  });

  it('melempar CANNOT_DEACTIVATE_SELF saat admin menonaktifkan sendiri', async () => {
    await expect(
      service.updateUserStatus('admin_1', false, 'admin_1'),
    ).rejects.toMatchObject({
      code: 'CANNOT_DEACTIVATE_SELF',
      status: HttpStatus.UNPROCESSABLE_ENTITY,
    });
  });

  it('melempar NOT_FOUND saat pengguna tidak ada', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(
      service.updateUserStatus('u_missing', false, 'admin_1'),
    ).rejects.toMatchObject({
      response: { code: 'NOT_FOUND', statusCode: HttpStatus.NOT_FOUND },
      status: HttpStatus.NOT_FOUND,
    });
  });

  it('memungkinkan mengaktifkan kembali akun sendiri', async () => {
    prisma.user.findUnique.mockResolvedValue(user);
    const updated = { ...user, isActive: true };
    prisma.user.update.mockResolvedValue(updated);

    const result = await service.updateUserStatus('u_1', true, 'u_1');

    expect(result.data.isActive).toBe(true);
  });
});
