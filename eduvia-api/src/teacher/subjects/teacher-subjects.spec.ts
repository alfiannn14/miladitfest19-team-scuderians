import { Test } from '@nestjs/testing';
import { HttpStatus } from '@nestjs/common';
import { TeacherSubjectsService } from './teacher-subjects.service.js';
import { PrismaService } from '../../prisma.service.js';

function makePrisma() {
  const prisma: any = {
    teacherProfile: { findUnique: vi.fn() },
    teacherSubject: {
      findMany: vi.fn(),
      deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
      createMany: vi.fn().mockResolvedValue({ count: 0 }),
    },
    subject: { findMany: vi.fn() },
  };
  prisma.$transaction = vi.fn(async (callback: any) => callback(prisma));

  return prisma;
}

async function createService(prisma: any) {
  const module = await Test.createTestingModule({
    providers: [
      TeacherSubjectsService,
      { provide: PrismaService, useValue: prisma },
    ],
  }).compile();

  return module.get(TeacherSubjectsService);
}

function listRow(subjectId: string, name: string, jenjang: string) {
  return { subjectId, jenjang, subject: { name } };
}

describe('TeacherSubjectsService', () => {
  let service: TeacherSubjectsService;
  let prisma: any;

  beforeEach(async () => {
    prisma = makePrisma();
    service = await createService(prisma);
  });

  it('mengembalikan bidang ajar beserta nama mapel', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue({ id: 'tp_1' });
    prisma.teacherSubject.findMany.mockResolvedValue([
      listRow('s1', 'Matematika', 'SMP'),
      listRow('s1', 'Matematika', 'SMA_SMK'),
    ]);

    const result = await service.getMySubjects('u_1');

    expect(result).toEqual({
      data: [
        { subjectId: 's1', name: 'Matematika', jenjang: 'SMP' },
        { subjectId: 's1', name: 'Matematika', jenjang: 'SMA_SMK' },
      ],
    });
  });

  it('mengembalikan NOT_FOUND jika profil pengajar tidak ada', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue(null);

    await expect(service.getMySubjects('u_x')).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: HttpStatus.NOT_FOUND,
    });
  });

  it('menolak items kosong', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue({ id: 'tp_1' });

    await expect(
      service.replaceMySubjects('u_1', { items: [] }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('menolak kombinasi mapel dan jenjang duplikat', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue({ id: 'tp_1' });

    await expect(
      service.replaceMySubjects('u_1', {
        items: [
          { subjectId: 's1', jenjang: 'SMP' },
          { subjectId: 's1', jenjang: 'SMP' },
        ],
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: expect.stringContaining('duplikat'),
    });
  });

  it('menolak jenjang yang tidak valid', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue({ id: 'tp_1' });

    await expect(
      service.replaceMySubjects('u_1', {
        items: [
          { subjectId: 's1', jenjang: 'SD' },
          { subjectId: 's2', jenjang: 'SMA' as unknown as 'SMP' },
        ],
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('menolak subjectId yang tidak ditemukan', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue({ id: 'tp_1' });
    prisma.subject.findMany.mockResolvedValue([]);
    prisma.teacherSubject.findMany.mockResolvedValue([]);

    await expect(
      service.replaceMySubjects('u_1', {
        items: [{ subjectId: 's_x', jenjang: 'SMP' }],
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: expect.stringContaining('tidak ditemukan'),
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('mengganti seluruh bidang ajar dalam satu transaksi', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue({ id: 'tp_1' });
    prisma.subject.findMany.mockResolvedValue([
      { id: 's1', name: 'Matematika', isActive: true },
      { id: 's2', name: 'IPA', isActive: true },
    ]);
    prisma.teacherSubject.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([listRow('s1', 'Matematika', 'SMP')]);

    const result = await service.replaceMySubjects('u_1', {
      items: [{ subjectId: 's1', jenjang: 'SMP' }],
    });

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(prisma.teacherSubject.deleteMany).toHaveBeenCalledWith({
      where: { teacherProfileId: 'tp_1' },
    });
    expect(prisma.teacherSubject.createMany).toHaveBeenCalledWith({
      data: [{ teacherProfileId: 'tp_1', subjectId: 's1', jenjang: 'SMP' }],
    });
    expect(result.data).toEqual([
      { subjectId: 's1', name: 'Matematika', jenjang: 'SMP' },
    ]);
  });

  it('mengizinkan mapel nonaktif yang sudah dipilih sebelumnya', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue({ id: 'tp_1' });
    prisma.subject.findMany.mockResolvedValue([
      { id: 's1', name: 'Mapel Lama', isActive: false },
    ]);
    prisma.teacherSubject.findMany
      .mockResolvedValueOnce([{ subjectId: 's1', jenjang: 'SMP' }])
      .mockResolvedValueOnce([listRow('s1', 'Mapel Lama', 'SMP')]);

    const result = await service.replaceMySubjects('u_1', {
      items: [{ subjectId: 's1', jenjang: 'SMP' }],
    });

    expect(prisma.teacherSubject.createMany).toHaveBeenCalled();
    expect(result.data).toHaveLength(1);
  });

  it('menolak mapel nonaktif yang baru ditambahkan', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue({ id: 'tp_1' });
    prisma.subject.findMany.mockResolvedValue([
      { id: 's1', name: 'Mapel Lama', isActive: false },
    ]);
    prisma.teacherSubject.findMany.mockResolvedValue([]);

    await expect(
      service.replaceMySubjects('u_1', {
        items: [{ subjectId: 's1', jenjang: 'SMP' }],
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: expect.stringContaining('dinonaktifkan'),
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
