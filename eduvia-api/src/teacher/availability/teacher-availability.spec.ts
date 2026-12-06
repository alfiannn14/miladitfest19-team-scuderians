import { Test } from '@nestjs/testing';
import { HttpStatus } from '@nestjs/common';
import { TeacherAvailabilityService } from './teacher-availability.service.js';
import { PrismaService } from '../../prisma.service.js';

function makePrisma() {
  const prisma: any = {
    teacherProfile: { findUnique: vi.fn() },
    availability: {
      findMany: vi.fn(),
      deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
      createMany: vi.fn().mockResolvedValue({ count: 0 }),
    },
  };
  prisma.$transaction = vi.fn(async (callback: any) => callback(prisma));

  return prisma;
}

async function createService(prisma: any) {
  const module = await Test.createTestingModule({
    providers: [
      TeacherAvailabilityService,
      { provide: PrismaService, useValue: prisma },
    ],
  }).compile();

  return module.get(TeacherAvailabilityService);
}

function row(day: string, startTime: string, endTime: string, date: string | null = null) {
  return { day, date, startTime, endTime };
}

describe('TeacherAvailabilityService', () => {
  let service: TeacherAvailabilityService;
  let prisma: any;

  beforeEach(async () => {
    prisma = makePrisma();
    service = await createService(prisma);
  });

  it('mengembalikan jadwal terurut berdasarkan hari dan jam mulai', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue({ id: 'tp_1' });
    prisma.availability.findMany.mockResolvedValue([
      row('SABTU', '13:00', '15:00'),
      row('SENIN', '09:00', '11:00'),
      row('SABTU', '09:00', '11:00'),
    ]);

    const result = await service.getMyAvailabilities('u_1');

    expect(result).toEqual({
      data: [
        { day: 'SENIN', date: null, startTime: '09:00', endTime: '11:00' },
        { day: 'SABTU', date: null, startTime: '09:00', endTime: '11:00' },
        { day: 'SABTU', date: null, startTime: '13:00', endTime: '15:00' },
      ],
    });
  });

  it('mengembalikan NOT_FOUND jika profil pengajar tidak ada', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue(null);

    await expect(service.getMyAvailabilities('u_x')).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: HttpStatus.NOT_FOUND,
    });
  });

  it('menolak items yang bukan array', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue({ id: 'tp_1' });

    await expect(
      service.replaceMyAvailabilities('u_1', {} as any),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: expect.stringContaining('array'),
    });
  });

  it('menolak hari yang tidak valid', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue({ id: 'tp_1' });

    await expect(
      service.replaceMyAvailabilities('u_1', {
        items: [{ day: 'AHAD' as any, startTime: '09:00', endTime: '11:00' }],
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('menolak format jam yang salah', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue({ id: 'tp_1' });

    await expect(
      service.replaceMyAvailabilities('u_1', {
        items: [{ day: 'SENIN', startTime: '9:00', endTime: '11:00' }],
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: expect.stringContaining('HH:mm'),
    });
  });

  it('menolak startTime yang tidak lebih awal dari endTime', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue({ id: 'tp_1' });

    await expect(
      service.replaceMyAvailabilities('u_1', {
        items: [{ day: 'SENIN', startTime: '11:00', endTime: '11:00' }],
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('menolak jadwal yang bertumpuk pada hari yang sama', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue({ id: 'tp_1' });

    await expect(
      service.replaceMyAvailabilities('u_1', {
        items: [
          { day: 'SENIN', startTime: '09:00', endTime: '12:00' },
          { day: 'SENIN', startTime: '11:00', endTime: '13:00' },
        ],
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: expect.stringContaining('bertumpuk'),
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('mengizinkan rentang bersambung pada hari yang sama', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue({ id: 'tp_1' });
    prisma.availability.findMany.mockResolvedValue([
      row('SENIN', '09:00', '12:00'),
      row('SENIN', '12:00', '15:00'),
    ]);

    const result = await service.replaceMyAvailabilities('u_1', {
      items: [
        { day: 'SENIN', startTime: '09:00', endTime: '12:00' },
        { day: 'SENIN', startTime: '12:00', endTime: '15:00' },
      ],
    });

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(result.data).toHaveLength(2);
  });

  it('mengganti seluruh jadwal dalam satu transaksi', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue({ id: 'tp_1' });
    prisma.availability.findMany.mockResolvedValue([
      row('SABTU', '09:00', '15:00'),
    ]);

    const result = await service.replaceMyAvailabilities('u_1', {
      items: [{ day: 'SABTU', startTime: '09:00', endTime: '15:00' }],
    });

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(prisma.availability.deleteMany).toHaveBeenCalledWith({
      where: { teacherProfileId: 'tp_1' },
    });
    expect(prisma.availability.createMany).toHaveBeenCalledWith({
      data: [
        {
          teacherProfileId: 'tp_1',
          day: 'SABTU',
          date: null,
          startTime: '09:00',
          endTime: '15:00',
        },
      ],
    });
    expect(result.data).toEqual([
      { day: 'SABTU', date: null, startTime: '09:00', endTime: '15:00' },
    ]);
  });

  it('menyimpan tanggal dan menurunkan hari dari tanggal', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue({ id: 'tp_1' });
    prisma.availability.findMany.mockResolvedValue([
      row('SABTU', '09:00', '11:00', '2026-12-05'),
    ]);

    const result = await service.replaceMyAvailabilities('u_1', {
      // 2026-12-05 adalah hari Sabtu; day yang dikirim sengaja salah.
      items: [{ day: 'SENIN', date: '2026-12-05', startTime: '09:00', endTime: '11:00' }],
    });

    expect(prisma.availability.createMany).toHaveBeenCalledWith({
      data: [
        {
          teacherProfileId: 'tp_1',
          day: 'SABTU',
          date: '2026-12-05',
          startTime: '09:00',
          endTime: '11:00',
        },
      ],
    });
    expect(result.data).toEqual([
      { day: 'SABTU', date: '2026-12-05', startTime: '09:00', endTime: '11:00' },
    ]);
  });

  it('mengizinkan slot mingguan dan slot bertanggal pada hari yang sama', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue({ id: 'tp_1' });
    prisma.availability.findMany.mockResolvedValue([]);

    const result = await service.replaceMyAvailabilities('u_1', {
      items: [
        { day: 'SABTU', startTime: '09:00', endTime: '12:00' },
        { day: 'SABTU', date: '2026-12-05', startTime: '09:00', endTime: '12:00' },
      ],
    });

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(result.data).toEqual([]);
  });

  it('menolak tanggal yang tidak valid', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue({ id: 'tp_1' });

    await expect(
      service.replaceMyAvailabilities('u_1', {
        items: [{ day: 'SENIN', date: '2026-13-40', startTime: '09:00', endTime: '11:00' }],
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('mengizinkan items kosong untuk mengosongkan jadwal', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue({ id: 'tp_1' });
    prisma.availability.findMany.mockResolvedValue([]);

    const result = await service.replaceMyAvailabilities('u_1', { items: [] });

    expect(prisma.availability.deleteMany).toHaveBeenCalledWith({
      where: { teacherProfileId: 'tp_1' },
    });
    expect(prisma.availability.createMany).not.toHaveBeenCalled();
    expect(result).toEqual({ data: [] });
  });
});
