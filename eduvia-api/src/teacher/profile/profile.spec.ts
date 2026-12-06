import { Test } from '@nestjs/testing';
import { HttpStatus } from '@nestjs/common';
import { TeacherProfileService } from './profile.service.js';
import { PrismaService } from '../../prisma.service.js';

const now = new Date('2026-12-06T08:00:00+07:00');

function makeProfile(overrides: Record<string, any> = {}) {
  return {
    id: 'tp_1',
    userId: 'u_1',
    verificationStatus: 'MENUNGGU_PENINJAUAN',
    verifiedAt: null,
    teacherType: 'LULUSAN',
    phone: null,
    bio: null,
    education: null,
    experience: null,
    serviceRadiusKm: 5,
    hourlyRate: null,
    baseLatitude: null,
    baseLongitude: null,
    createdAt: now,
    updatedAt: now,
    user: { id: 'u_1', name: 'Rizky Pratama' },
    subjects: [],
    availabilities: [],
    ...overrides,
  };
}

function makePrisma(overrides: Record<string, any> = {}) {
  return {
    teacherProfile: {
      findUnique: vi.fn(),
      update: vi.fn(),
      ...overrides.teacherProfile,
    },
  } as any;
}

async function createService(prisma: any) {
  const module = await Test.createTestingModule({
    providers: [
      TeacherProfileService,
      { provide: PrismaService, useValue: prisma },
    ],
  }).compile();

  return module.get(TeacherProfileService);
}

describe('TeacherProfileService', () => {
  let service: TeacherProfileService;
  let prisma: any;

  beforeEach(async () => {
    prisma = makePrisma();
    service = await createService(prisma);
  });

  it('mengembalikan profil pengajar beserta checklist pencarian', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue(makeProfile());

    const result = await service.getMyProfile('u_1');

    expect(result.data).toMatchObject({
      id: 'tp_1',
      name: 'Rizky Pratama',
      teacherType: 'LULUSAN',
      serviceRadiusKm: 5,
      isSearchable: false,
    });
    expect(result.data.missingForSearch).toEqual([
      'HOURLY_RATE',
      'LOCATION',
      'SUBJECTS',
      'VERIFICATION',
    ]);
  });

  it('menandai profil siap dicari ketika semua syarat terpenuhi', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue(
      makeProfile({
        verificationStatus: 'TERVERIFIKASI',
        hourlyRate: 60_000,
        baseLatitude: 0.471,
        baseLongitude: 101.383,
        subjects: [
          { subjectId: 'sub_1', jenjang: 'SMP', subject: { name: 'Matematika' } },
        ],
      }),
    );

    const result = await service.getMyProfile('u_1');

    expect(result.data.isSearchable).toBe(true);
    expect(result.data.missingForSearch).toEqual([]);
    expect(result.data.subjects).toEqual([
      { subjectId: 'sub_1', name: 'Matematika', jenjang: 'SMP' },
    ]);
  });

  it('mengembalikan NOT_FOUND jika profil tidak ada', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue(null);

    await expect(service.getMyProfile('u_x')).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: HttpStatus.NOT_FOUND,
    });
  });

  it('memperbarui sebagian profil dan membulatkan angka', async () => {
    const existing = makeProfile();
    prisma.teacherProfile.findUnique.mockResolvedValue(existing);
    prisma.teacherProfile.update.mockResolvedValue({
      ...existing,
      phone: '08123456789',
      hourlyRate: 60_000,
      serviceRadiusKm: 7,
    });

    const result = await service.updateMyProfile('u_1', {
      phone: '  08123456789 ',
      hourlyRate: 59_999.6,
      serviceRadiusKm: 6.6,
    });

    expect(prisma.teacherProfile.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 'u_1' },
        data: {
          phone: '08123456789',
          hourlyRate: 60_000,
          serviceRadiusKm: 7,
        },
      }),
    );
    expect(result.data.hourlyRate).toBe(60_000);
    expect(result.data.serviceRadiusKm).toBe(7);
  });

  it('menolak PATCH tanpa field yang dikenal', async () => {
    await expect(service.updateMyProfile('u_1', {})).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      status: HttpStatus.UNPROCESSABLE_ENTITY,
    });
  });

  it('PUT mewajibkan tarif dan koordinat', async () => {
    await expect(
      service.replaceMyProfile('u_1', { phone: '08123' }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      status: HttpStatus.UNPROCESSABLE_ENTITY,
    });
  });

  it('menolak latitude di luar rentang', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue(makeProfile());

    await expect(
      service.updateMyProfile('u_1', { baseLatitude: 123 }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('menolak teacherType yang tidak valid', async () => {
    prisma.teacherProfile.findUnique.mockResolvedValue(makeProfile());

    await expect(
      service.updateMyProfile('u_1', {
        teacherType: 'GURU' as unknown as 'LULUSAN',
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('memberi peringatan tarif di luar rentang jenjang yang diajar', async () => {
    const existing = makeProfile({
      subjects: [
        { subjectId: 'sub_1', jenjang: 'SD', subject: { name: 'Matematika' } },
        { subjectId: 'sub_2', jenjang: 'SMP', subject: { name: 'IPA' } },
      ],
    });
    prisma.teacherProfile.findUnique.mockResolvedValue(existing);
    prisma.teacherProfile.update.mockResolvedValue({
      ...existing,
      hourlyRate: 200_000,
    });

    const result = await service.updateMyProfile('u_1', {
      hourlyRate: 200_000,
    });

    expect(result.data.warnings).toEqual([
      'Tarif di luar rentang rekomendasi Rp35.000 - Rp75.000.',
    ]);
  });
});
