import { Test } from '@nestjs/testing';
import { HttpStatus } from '@nestjs/common';
import { TeacherMatchService } from './teacher-match.service.js';
import { PrismaService } from '../../prisma.service.js';

function makePrisma() {
  return {
    subject: { findUnique: vi.fn() },
    teacherProfile: { findMany: vi.fn() },
  };
}

async function createService(prisma: any) {
  const module = await Test.createTestingModule({
    providers: [
      TeacherMatchService,
      { provide: PrismaService, useValue: prisma },
    ],
  }).compile();

  return module.get(TeacherMatchService);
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
    serviceRadiusKm: 5,
    hourlyRate: 60000,
    baseLatitude: 0.471,
    baseLongitude: 101.383,
    createdAt: new Date('2026-11-01T00:00:00Z'),
    updatedAt: new Date('2026-11-01T00:00:00Z'),
    user: { id: 'u_1', name: 'Rizky Pratama', isActive: true },
    subjects: [
      {
        subjectId: 's_1',
        jenjang: 'SMP',
        subject: { name: 'Matematika' },
      },
    ],
    availabilities: [{ day: 'SABTU', startTime: '09:00', endTime: '15:00' }],
    ...overrides,
  };
}

const VALID_BODY = {
  jenjang: 'SMP',
  subjectId: 's_1',
  latitude: 0.471,
  longitude: 101.383,
};

describe('TeacherMatchService', () => {
  let service: TeacherMatchService;
  let prisma: any;

  beforeEach(async () => {
    prisma = makePrisma();
    prisma.subject.findUnique.mockResolvedValue({ id: 's_1' });
    service = await createService(prisma);
  });

  it('memilih pengajar terdekat dalam radius', async () => {
    prisma.teacherProfile.findMany.mockResolvedValue([
      profileRow({ id: 'tp_far', baseLatitude: 0.49, baseLongitude: 101.383 }),
      profileRow({ id: 'tp_near', baseLatitude: 0.471, baseLongitude: 101.383 }),
    ]);

    const result = await service.matchTeacher(VALID_BODY);

    expect(result.data.teacher.id).toBe('tp_near');
    expect(result.data.distanceKm).toBe(0);
  });

  it('memilih tarif terendah jika jarak sama', async () => {
    prisma.teacherProfile.findMany.mockResolvedValue([
      profileRow({ id: 'tp_mahal', hourlyRate: 90000 }),
      profileRow({ id: 'tp_murah', hourlyRate: 45000 }),
    ]);

    const result = await service.matchTeacher(VALID_BODY);

    expect(result.data.teacher.id).toBe('tp_murah');
  });

  it('mengabaikan pengajar di luar radius layanan', async () => {
    prisma.teacherProfile.findMany.mockResolvedValue([
      profileRow({
        id: 'tp_luar',
        baseLatitude: 0.6,
        baseLongitude: 101.383,
        serviceRadiusKm: 1,
      }),
    ]);

    await expect(service.matchTeacher(VALID_BODY)).rejects.toMatchObject({
      code: 'NO_TEACHER_AVAILABLE',
      status: HttpStatus.NOT_FOUND,
    });
  });

  it('mengembalikan NO_TEACHER_AVAILABLE jika tidak ada kandidat', async () => {
    prisma.teacherProfile.findMany.mockResolvedValue([]);

    await expect(service.matchTeacher(VALID_BODY)).rejects.toMatchObject({
      code: 'NO_TEACHER_AVAILABLE',
      status: 404,
    });
  });

  it('mengirim excludeTeacherIds ke query', async () => {
    prisma.teacherProfile.findMany.mockResolvedValue([profileRow()]);

    await service.matchTeacher({
      ...VALID_BODY,
      excludeTeacherIds: ['tp_2', 'tp_2', ' tp_3 '],
    });

    expect(prisma.teacherProfile.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: { notIn: ['tp_2', 'tp_3'] },
        }),
      }),
    );
  });

  it('memakai kriteria kelayakan pada query', async () => {
    prisma.teacherProfile.findMany.mockResolvedValue([profileRow()]);

    await service.matchTeacher(VALID_BODY);

    expect(prisma.teacherProfile.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          verificationStatus: 'TERVERIFIKASI',
          user: { is: { isActive: true } },
          hourlyRate: { not: null },
          baseLatitude: { not: null },
          baseLongitude: { not: null },
          subjects: { some: { subjectId: 's_1', jenjang: 'SMP' } },
        }),
      }),
    );
  });

  it('menolak jenjang yang tidak valid', async () => {
    await expect(
      service.matchTeacher({ ...VALID_BODY, jenjang: 'SMA' as any }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(prisma.subject.findUnique).not.toHaveBeenCalled();
  });

  it('menolak subjectId kosong', async () => {
    await expect(
      service.matchTeacher({ ...VALID_BODY, subjectId: '   ' }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('menolak koordinat di luar batas', async () => {
    await expect(
      service.matchTeacher({ ...VALID_BODY, latitude: 91 }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(
      service.matchTeacher({ ...VALID_BODY, longitude: -181 }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('menolak excludeTeacherIds yang bukan array', async () => {
    await expect(
      service.matchTeacher({
        ...VALID_BODY,
        excludeTeacherIds: 'tp_1' as any,
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('menolak mata pelajaran yang tidak ada', async () => {
    prisma.subject.findUnique.mockResolvedValue(null);

    await expect(service.matchTeacher(VALID_BODY)).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: expect.stringContaining('tidak ditemukan'),
    });
    expect(prisma.teacherProfile.findMany).not.toHaveBeenCalled();
  });

  it('memetakan detail pengajar dan jarak yang dibulatkan', async () => {
    prisma.teacherProfile.findMany.mockResolvedValue([
      profileRow({
        id: 'tp_9',
        baseLatitude: 0.48,
        baseLongitude: 101.383,
        availabilities: [
          { day: 'SABTU', startTime: '13:00', endTime: '15:00' },
          { day: 'SENIN', startTime: '09:00', endTime: '11:00' },
          { day: 'SABTU', startTime: '09:00', endTime: '11:00' },
        ],
        subjects: [
          {
            subjectId: 's_2',
            jenjang: 'SMP',
            subject: { name: 'Bahasa Inggris' },
          },
          {
            subjectId: 's_1',
            jenjang: 'SMP',
            subject: { name: 'Matematika' },
          },
        ],
      }),
    ]);

    const result = await service.matchTeacher(VALID_BODY);

    expect(result.data.teacher).toMatchObject({
      id: 'tp_9',
      name: 'Rizky Pratama',
      areaLabel: null,
      hourlyRate: 60000,
      verifiedAt: '2026-11-10T03:00:00.000Z',
    });
    expect(result.data.teacher.subjects.map((s) => s.name)).toEqual([
      'Bahasa Inggris',
      'Matematika',
    ]);
    expect(result.data.teacher.availabilities).toEqual([
      { day: 'SENIN', date: null, startTime: '09:00', endTime: '11:00' },
      { day: 'SABTU', date: null, startTime: '09:00', endTime: '11:00' },
      { day: 'SABTU', date: null, startTime: '13:00', endTime: '15:00' },
    ]);
    expect(result.data.distanceKm).toBeCloseTo(1);
  });
});
