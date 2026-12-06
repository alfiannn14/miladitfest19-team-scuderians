import { Test } from '@nestjs/testing';
import { HttpStatus } from '@nestjs/common';
import { SubjectsService } from './subjects.service.js';
import { PrismaService } from '../../prisma.service.js';

const now = new Date('2026-12-06T08:00:00+07:00');

const subject = {
  id: 'sub_1',
  name: 'Matematika',
  code: 'MTH',
  isActive: true,
  createdAt: now,
  updatedAt: now,
};

function makePrisma(overrides: Record<string, any> = {}) {
  const prisma: any = {
    subject: {
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      ...overrides.subject,
    },
    $transaction: vi.fn(async (arg: any) => {
      if (Array.isArray(arg)) {
        return Promise.all(arg);
      }
      return arg(prisma);
    }),
  };
  return prisma;
}

async function createService() {
  const prisma = makePrisma();
  const module = await Test.createTestingModule({
    providers: [SubjectsService, { provide: PrismaService, useValue: prisma }],
  }).compile();

  return { service: module.get(SubjectsService), prisma };
}

describe('SubjectsService', () => {
  let service: SubjectsService;
  let prisma: any;

  beforeEach(async () => {
    ({ service, prisma } = await createService());
  });

  it('mengembalikan daftar mata pelajaran dengan pagination dan filter', async () => {
    prisma.subject.findMany.mockResolvedValue([subject]);
    prisma.subject.count.mockResolvedValue(1);

    const result = await service.listSubjects({
      search: 'mat',
      isActive: 'true',
      page: '1',
      limit: '10',
    });

    expect(result.data).toHaveLength(1);
    expect(result.data[0]).toMatchObject({
      id: 'sub_1',
      name: 'Matematika',
      code: 'MTH',
      isActive: true,
    });
    expect(result.meta).toEqual({
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1,
    });
    expect(prisma.subject.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          isActive: true,
          OR: expect.any(Array),
        }),
        orderBy: { name: 'asc' },
        skip: 0,
        take: 10,
      }),
    );
  });

  it('menolak filter isActive yang tidak valid', async () => {
    await expect(
      service.listSubjects({ isActive: 'aktif' }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      status: HttpStatus.UNPROCESSABLE_ENTITY,
    });
  });

  it('mengambil detail mata pelajaran', async () => {
    prisma.subject.findUnique.mockResolvedValue(subject);

    const result = await service.getSubject('sub_1');

    expect(result.data.id).toBe('sub_1');
  });

  it('mengembalikan NOT_FOUND untuk id yang tidak ada', async () => {
    prisma.subject.findUnique.mockResolvedValue(null);

    await expect(service.getSubject('sub_x')).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: HttpStatus.NOT_FOUND,
    });
  });

  it('membuat mata pelajaran baru dengan kode yang dinormalisasi', async () => {
    prisma.subject.findFirst.mockResolvedValue(null);
    prisma.subject.create.mockResolvedValue({ ...subject, code: 'ENG' });

    const result = await service.createSubject({
      name: '  Bahasa Inggris  ',
      code: ' eng ',
      isActive: true,
    });

    expect(prisma.subject.create).toHaveBeenCalledWith({
      data: { name: 'Bahasa Inggris', code: 'ENG', isActive: true },
    });
    expect(result.data.code).toBe('ENG');
  });

  it('menolak nama mata pelajaran yang sudah ada', async () => {
    prisma.subject.findFirst.mockResolvedValueOnce(subject);

    await expect(
      service.createSubject({ name: 'Matematika', code: 'MTH2' }),
    ).rejects.toMatchObject({
      code: 'SUBJECT_ALREADY_EXISTS',
      status: HttpStatus.UNPROCESSABLE_ENTITY,
    });
    expect(prisma.subject.create).not.toHaveBeenCalled();
  });

  it('menolak kode mata pelajaran yang sudah dipakai', async () => {
    prisma.subject.findFirst
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(subject);

    await expect(
      service.createSubject({ name: 'Matematika Lanjut', code: 'MTH' }),
    ).rejects.toMatchObject({
      code: 'SUBJECT_CODE_ALREADY_EXISTS',
      status: HttpStatus.UNPROCESSABLE_ENTITY,
    });
    expect(prisma.subject.create).not.toHaveBeenCalled();
  });

  it('menolak nama yang terlalu pendek', async () => {
    await expect(service.createSubject({ name: 'M' })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      status: HttpStatus.UNPROCESSABLE_ENTITY,
    });
  });

  it('memperbarui mata pelajaran milik sendiri tanpa bentrok nama', async () => {
    prisma.subject.findUnique.mockResolvedValue(subject);
    prisma.subject.findFirst.mockResolvedValue(null);
    prisma.subject.update.mockResolvedValue({
      ...subject,
      isActive: false,
    });

    const result = await service.updateSubject('sub_1', {
      name: 'Matematika',
      isActive: false,
    });

    expect(prisma.subject.update).toHaveBeenCalledWith({
      where: { id: 'sub_1' },
      data: { name: 'Matematika', code: 'MTH', isActive: false },
    });
    expect(result.data.isActive).toBe(false);
  });

  it('menolak update tanpa field apa pun', async () => {
    prisma.subject.findUnique.mockResolvedValue(subject);

    await expect(service.updateSubject('sub_1', {})).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
  });

  it('mengembalikan NOT_FOUND saat update id yang tidak ada', async () => {
    prisma.subject.findUnique.mockResolvedValue(null);

    await expect(
      service.updateSubject('sub_x', { name: 'Baru' }),
    ).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: HttpStatus.NOT_FOUND,
    });
  });

  it('menonaktifkan (soft-delete) mata pelajaran', async () => {
    prisma.subject.findUnique.mockResolvedValue(subject);
    prisma.subject.update.mockResolvedValue({
      ...subject,
      isActive: false,
    });

    const result = await service.deleteSubject('sub_1');

    expect(prisma.subject.update).toHaveBeenCalledWith({
      where: { id: 'sub_1' },
      data: { isActive: false },
    });
    expect(result.data.isActive).toBe(false);
  });
});
