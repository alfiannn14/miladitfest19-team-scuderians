import { Test } from '@nestjs/testing';
import { BookingService } from './booking.service.js';
import { PrismaService } from '../prisma.service.js';

function nextMondayJakarta(hour: number, minute: number): Date {
  const now = new Date();
  const day = now.getUTCDay();
  let add = (1 - day + 7) % 7;
  if (add === 0) add = 7;
  const target = new Date(now.getTime() + add * 24 * 60 * 60 * 1000);
  const utcHour = (hour - 7 + 24) % 24;
  target.setUTCHours(utcHour, minute, 0, 0);
  return target;
}

const START_AT = nextMondayJakarta(9, 0);

function teacherProfile(overrides: Record<string, unknown> = {}) {
  return {
    id: 'tp1',
    hourlyRate: 60000,
    baseLatitude: 0.47,
    baseLongitude: 101.38,
    serviceRadiusKm: 10,
    verificationStatus: 'TERVERIFIKASI',
    isAcceptingBookings: true,
    user: { id: 'u1', name: 'Budi', isActive: true },
    subjects: [{ subjectId: 'sub1', jenjang: 'SMP' }],
    availabilities: [{ day: 'SENIN', startTime: '08:00', endTime: '12:00' }],
    ...overrides,
  };
}

function bookingRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'b1',
    seekerId: 's1',
    teacherId: 'tp1',
    subjectId: 'sub1',
    jenjang: 'SMP',
    startAt: START_AT,
    durationHours: 2,
    latitude: 0.471,
    longitude: 101.383,
    distanceKm: 2.4,
    addressNote: null,
    hourlyRateSnapshot: 60000,
    transportFee: 0,
    totalPrice: 120000,
    status: 'MENUNGGU_KONFIRMASI',
    respondedAt: null,
    rejectionReason: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    seeker: { id: 's1', name: 'Siti' },
    teacher: {
      id: 'tp1',
      areaLabel: 'Area Pekanbaru',
      baseLatitude: 0.47,
      baseLongitude: 101.38,
      user: { id: 'u1', name: 'Budi' },
    },
    subject: { id: 'sub1', name: 'Matematika' },
    ...overrides,
  };
}

function makePrisma() {
  const tx = {
    teacherProfile: { findUnique: vi.fn() },
    booking: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      updateMany: vi.fn(),
      update: vi.fn(),
    },
  };
  const prisma = {
    teacherProfile: { findUnique: vi.fn() },
    booking: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      updateMany: vi.fn(),
      update: vi.fn(),
    },
    $transaction: vi.fn(async (arg: any) =>
      Array.isArray(arg) ? Promise.all(arg) : arg(tx),
    ),
  };
  return { prisma, tx };
}

const validBody = {
  teacherId: 'tp1',
  subjectId: 'sub1',
  jenjang: 'SMP',
  startAt: START_AT.toISOString(),
  durationHours: 2,
  latitude: 0.471,
  longitude: 101.383,
  addressNote: 'Rumah Ibu Ratna',
};

describe('BookingService (core)', () => {
  let service: any;
  let prisma: any;
  let tx: any;

  beforeEach(async () => {
    const made = makePrisma();
    prisma = made.prisma;
    tx = made.tx;
    const module = await Test.createTestingModule({
      providers: [
        BookingService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = module.get(BookingService);
  });

  describe('create', () => {
    it('berhasil membuat booking', async () => {
      tx.teacherProfile.findUnique.mockResolvedValue(teacherProfile());
      tx.booking.findMany.mockResolvedValue([]);
      tx.booking.create.mockResolvedValue(bookingRow());

      const result = await service.create('s1', validBody);

      expect(result.data.id).toBe('b1');
      expect(result.data.status).toBe('MENUNGGU_KONFIRMASI');
      expect(tx.booking.create).toHaveBeenCalled();
    });

    it('menolak saat pengajar tidak ditemukan', async () => {
      tx.teacherProfile.findUnique.mockResolvedValue(null);
      await expect(service.create('s1', validBody)).rejects.toMatchObject({
        code: 'NOT_FOUND',
      });
    });

    it('menolak saat akun pengajar tidak aktif', async () => {
      tx.teacherProfile.findUnique.mockResolvedValue(
        teacherProfile({ user: { id: 'u1', name: 'Budi', isActive: false } }),
      );
      await expect(service.create('s1', validBody)).rejects.toMatchObject({
        code: 'TEACHER_NOT_BOOKABLE',
      });
    });

    it('menolak saat pengajar belum terverifikasi', async () => {
      tx.teacherProfile.findUnique.mockResolvedValue(
        teacherProfile({ verificationStatus: 'DITOLAK' }),
      );
      await expect(service.create('s1', validBody)).rejects.toMatchObject({
        code: 'TEACHER_NOT_BOOKABLE',
      });
    });

    it('menolak saat isAcceptingBookings false', async () => {
      tx.teacherProfile.findUnique.mockResolvedValue(
        teacherProfile({ isAcceptingBookings: false }),
      );
      await expect(service.create('s1', validBody)).rejects.toMatchObject({
        code: 'TEACHER_NOT_BOOKABLE',
      });
    });

    it('menolak saat mata pelajaran tidak ditawarkan', async () => {
      tx.teacherProfile.findUnique.mockResolvedValue(
        teacherProfile({ subjects: [{ subjectId: 'subX', jenjang: 'SMP' }] }),
      );
      await expect(service.create('s1', validBody)).rejects.toMatchObject({
        code: 'SUBJECT_NOT_OFFERED',
      });
    });

    it('menolak saat di luar area layanan', async () => {
      tx.teacherProfile.findUnique.mockResolvedValue(
        teacherProfile({ serviceRadiusKm: 1 }),
      );
      await expect(
        service.create('s1', {
          ...validBody,
          latitude: -6.2,
          longitude: 106.8,
        }),
      ).rejects.toMatchObject({
        code: 'OUT_OF_SERVICE_AREA',
      });
    });

    it('menolak saat di luar ketersediaan', async () => {
      tx.teacherProfile.findUnique.mockResolvedValue(
        teacherProfile({
          availabilities: [{ day: 'SELASA', startTime: '08:00', endTime: '12:00' }],
        }),
      );
      await expect(service.create('s1', validBody)).rejects.toMatchObject({
        code: 'OUTSIDE_AVAILABILITY',
      });
    });

    it('menolak saat jadwal bentrok', async () => {
      tx.teacherProfile.findUnique.mockResolvedValue(teacherProfile());
      tx.booking.findMany.mockResolvedValue([
        { id: 'b0', startAt: START_AT, durationHours: 2 },
      ]);
      await expect(service.create('s1', validBody)).rejects.toMatchObject({
        code: 'SCHEDULE_CONFLICT',
      });
    });

    it('menolak startAt di masa lalu', async () => {
      const past = new Date(Date.now() - 60_000).toISOString();
      await expect(
        service.create('s1', { ...validBody, startAt: past }),
      ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    });
  });

  describe('cancel', () => {
    it('berhasil membatalkan booking PENDING', async () => {
      prisma.booking.findUnique.mockResolvedValue(bookingRow());
      prisma.booking.update.mockResolvedValue(
        bookingRow({ status: 'DIBATALKAN', respondedAt: new Date() }),
      );

      const result = await service.cancel('s1', 'b1');
      expect(result.data.status).toBe('DIBATALKAN');
    });

    it('menolak akses booking milik lain (404)', async () => {
      prisma.booking.findUnique.mockResolvedValue(bookingRow());
      await expect(service.cancel('other', 'b1')).rejects.toMatchObject({
        code: 'NOT_FOUND',
      });
    });

    it('menolak pembatalan saat status bukan PENDING', async () => {
      prisma.booking.findUnique.mockResolvedValue(
        bookingRow({ status: 'DITERIMA' }),
      );
      await expect(service.cancel('s1', 'b1')).rejects.toMatchObject({
        code: 'INVALID_STATUS_TRANSITION',
      });
    });
  });

  describe('accept', () => {
    it('berhasil menerima booking', async () => {
      prisma.teacherProfile.findUnique.mockResolvedValue({ id: 'tp1' });
      tx.booking.findUnique
        .mockResolvedValueOnce(bookingRow())
        .mockResolvedValueOnce(bookingRow({ status: 'DITERIMA' }));
      tx.booking.findMany.mockResolvedValue([]);
      tx.booking.updateMany.mockResolvedValue({ count: 1 });

      const result = await service.accept('u1', 'b1');
      expect(result.data.status).toBe('DITERIMA');
    });

    it('menolak saat status bukan PENDING', async () => {
      prisma.teacherProfile.findUnique.mockResolvedValue({ id: 'tp1' });
      tx.booking.findUnique.mockResolvedValue(
        bookingRow({ status: 'DITERIMA' }),
      );
      await expect(service.accept('u1', 'b1')).rejects.toMatchObject({
        code: 'INVALID_STATUS_TRANSITION',
      });
    });

    it('menolak saat updateMany bersyarat gagal (perubahan status bersamaan)', async () => {
      prisma.teacherProfile.findUnique.mockResolvedValue({ id: 'tp1' });
      tx.booking.findUnique.mockResolvedValue(bookingRow());
      tx.booking.findMany.mockResolvedValue([]);
      tx.booking.updateMany.mockResolvedValue({ count: 0 });

      await expect(service.accept('u1', 'b1')).rejects.toMatchObject({
        code: 'INVALID_STATUS_TRANSITION',
      });
    });
  });

  describe('complete', () => {
    it('menolak saat sesi belum dimulai', async () => {
      prisma.teacherProfile.findUnique.mockResolvedValue({ id: 'tp1' });
      const future = new Date(Date.now() + 60 * 60 * 1000);
      prisma.booking.findUnique.mockResolvedValue(
        bookingRow({ status: 'DITERIMA', startAt: future }),
      );
      await expect(service.complete('u1', 'b1')).rejects.toMatchObject({
        code: 'SESSION_NOT_STARTED',
      });
    });

    it('berhasil menyelesaikan sesi yang sudah dimulai', async () => {
      prisma.teacherProfile.findUnique.mockResolvedValue({ id: 'tp1' });
      const past = new Date(Date.now() - 60 * 60 * 1000);
      prisma.booking.findUnique.mockResolvedValue(
        bookingRow({ status: 'DITERIMA', startAt: past }),
      );
      prisma.booking.update.mockResolvedValue(
        bookingRow({ status: 'SELESAI', startAt: past }),
      );

      const result = await service.complete('u1', 'b1');
      expect(result.data.status).toBe('SELESAI');
    });
  });

  describe('getDetail (lintas role)', () => {
    it('mengizinkan pencari pemilik', async () => {
      prisma.booking.findUnique.mockResolvedValue(bookingRow());
      const result = await service.getDetail('s1', 'PENCARI', 'b1');
      expect(result.data.id).toBe('b1');
    });

    it('menolak pencari bukan pemilik (404)', async () => {
      prisma.booking.findUnique.mockResolvedValue(bookingRow());
      await expect(
        service.getDetail('other', 'PENCARI', 'b1'),
      ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    });

    it('mengizinkan pengajar tujuan', async () => {
      prisma.booking.findUnique.mockResolvedValue(bookingRow());
      prisma.teacherProfile.findUnique.mockResolvedValue({ id: 'tp1' });
      const result = await service.getDetail('u1', 'PENGAJAR', 'b1');
      expect(result.data.id).toBe('b1');
    });

    it('menyertakan lokasi pencari & titik asal pengajar saat menunggu konfirmasi', async () => {
      prisma.booking.findUnique.mockResolvedValue(bookingRow());
      prisma.teacherProfile.findUnique.mockResolvedValue({ id: 'tp1' });
      const result = await service.getDetail('u1', 'PENGAJAR', 'b1');
      expect(result.data.location).toEqual({
        latitude: 0.471,
        longitude: 101.383,
        addressNote: null,
      });
      expect(result.data.teacherLocation).toEqual({
        latitude: 0.47,
        longitude: 101.38,
        addressNote: 'Area Pekanbaru',
      });
    });

    it('menyembunyikan lokasi pencari saat riwayat (ditolak)', async () => {
      prisma.booking.findUnique.mockResolvedValue(
        bookingRow({ status: 'DITOLAK' }),
      );
      prisma.teacherProfile.findUnique.mockResolvedValue({ id: 'tp1' });
      const result = await service.getDetail('u1', 'PENGAJAR', 'b1');
      expect(result.data.location).toBeNull();
      expect(result.data.teacherLocation).toEqual({
        latitude: 0.47,
        longitude: 101.38,
        addressNote: 'Area Pekanbaru',
      });
    });

    it('mengizinkan admin', async () => {
      prisma.booking.findUnique.mockResolvedValue(bookingRow());
      const result = await service.getDetail('admin', 'ADMIN', 'b1');
      expect(result.data.id).toBe('b1');
    });
  });

  describe('quote', () => {
    it('menghitung estimasi biaya', async () => {
      prisma.teacherProfile.findUnique.mockResolvedValue({
        hourlyRate: 60000,
        baseLatitude: 0.47,
        baseLongitude: 101.38,
        serviceRadiusKm: 10,
        verificationStatus: 'TERVERIFIKASI',
        isAcceptingBookings: true,
        user: { isActive: true },
      });

      const result = await service.quote('s1', {
        teacherId: 'tp1',
        durationHours: 2,
        latitude: 0.471,
        longitude: 101.383,
      });

      expect(result.data.hourlyRate).toBe(60000);
      expect(result.data.totalPrice).toBe(120000);
    });
  });
});