import { Test } from '@nestjs/testing';
import { TeacherDetailService } from './teacher-detail.service.js';
import { PrismaService } from '../../prisma.service.js';

function makePrisma() {
  return {
    teacherProfile: { findUnique: vi.fn() },
    booking: { findMany: vi.fn() },
  };
}

async function createService(prisma: any) {
  const module = await Test.createTestingModule({
    providers: [
      TeacherDetailService,
      { provide: PrismaService, useValue: prisma },
    ],
  }).compile();

  return module.get(TeacherDetailService);
}

function profileRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'tp_1',
    userId: 'u_1',
    verificationStatus: 'TERVERIFIKASI',
    verifiedAt: new Date('2026-11-10T03:00:00Z'),
    teacherType: 'LULUSAN',
    phone: '0812',
    bio: null,
    education: 'S1 Pendidikan Matematika',
    experience: 'Les privat 3 tahun',
    areaLabel: 'Kec. Tampan, Pekanbaru',
    serviceRadiusKm: 5,
    hourlyRate: 60000,
    baseLatitude: 0.471,
    baseLongitude: 101.383,
    user: { id: 'u_1', name: 'Rizky Pratama', isActive: true },
    subjects: [
      { subjectId: 's_1', jenjang: 'SMP', subject: { name: 'Matematika' } },
    ],
    availabilities: [{ day: 'SABTU', startTime: '09:00', endTime: '15:00' }],
    ...overrides,
  };
}

describe('TeacherDetailService', () => {
  let service: TeacherDetailService;
  let prisma: any;

  beforeEach(async () => {
    prisma = makePrisma();
    service = await createService(prisma);
  });

  it('menolak pengajar yang tidak ditemukan', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue(null);

    await expect(
      service.getTeacher('missing', 'PENCARI'),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('menyembunyikan pengajar belum terverifikasi dari PENCARI', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue(
      profileRow({ verificationStatus: 'MENUNGGU_PENINJAUAN' }),
    );

    await expect(
      service.getTeacher('tp_1', 'PENCARI'),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('mengizinkan ADMIN melihat semua status', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue(
      profileRow({ verificationStatus: 'MENUNGGU_PENINJAUAN' }),
    );

    const result = await service.getTeacher('tp_1', 'ADMIN');

    expect(result.data.verificationStatus).toBe('MENUNGGU_PENINJAUAN');
    expect(result.data.areaLabel).toBe('Kec. Tampan, Pekanbaru');
  });

  it('menghitung distanceKm ketika koordinat dikirim', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue(profileRow());

    const result = await service.getTeacher('tp_1', 'PENCARI', {
      latitude: 0.471,
      longitude: 101.383,
    });

    expect(result.data.distanceKm).toBe(0);
  });

  it('mengurangi slot dengan pesanan DITERIMA', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue(profileRow());
    // 2026-12-05 adalah hari SABTU. Pesanan 11:00-13:00 (2 jam) di hari yang sama.
    prisma.booking.findMany.mockResolvedValue([
      { startAt: new Date('2026-12-05T04:00:00Z'), durationHours: 2 },
    ]);

    const result = await service.getAvailability('tp_1', '2026-12-05');

    expect(result.data.day).toBe('SABTU');
    expect(result.data.slots).toEqual([
      { startTime: '09:00', endTime: '11:00' },
      { startTime: '13:00', endTime: '15:00' },
    ]);
  });

  it('menolak format tanggal tidak valid', async () => {
    await expect(
      service.getAvailability('tp_1', '2026-13-40'),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });
});