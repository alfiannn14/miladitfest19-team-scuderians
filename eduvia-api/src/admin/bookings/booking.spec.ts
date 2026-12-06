import { Test } from '@nestjs/testing';
import { HttpStatus } from '@nestjs/common';
import { BookingService } from './booking.service.js';
import { PrismaService } from '../../prisma.service.js';

const now = new Date('2026-12-05T08:00:00+07:00');

const booking = {
  id: 'bkg_1',
  seekerId: 'u_seeker_1',
  teacherId: 'tp_teacher_1',
  subjectId: 'sub_1',
  jenjang: 'SMP',
  startAt: now,
  durationHours: 2,
  latitude: 0.471,
  longitude: 101.383,
  distanceKm: 2.4,
  addressNote: 'Rumah Ibu Ratna',
  hourlyRateSnapshot: 60000,
  transportFee: 0,
  totalPrice: 120000,
  status: 'MENUNGGU_KONFIRMASI',
  respondedAt: null,
  rejectionReason: null,
  createdAt: now,
  updatedAt: now,
  seeker: {
    id: 'u_seeker_1',
    name: 'Siti',
    email: 'siti@mail.com',
  },
  teacher: {
    id: 'tp_teacher_1',
    user: {
      name: 'Budi',
      email: 'budi@mail.com',
    },
  },
  subject: {
    id: 'sub_1',
    name: 'Matematika',
  },
};

const BOOKING_INCLUDE = {
  seeker: { select: { id: true, name: true, email: true } },
  teacher: {
    select: {
      id: true,
      user: { select: { name: true, email: true } },
    },
  },
  subject: { select: { id: true, name: true } },
};

function makePrisma(overrides: any = {}) {
  const prisma = {
    booking: {
      findMany: vi.fn(),
      count: vi.fn(),
      ...overrides.booking,
    },
    $transaction: vi.fn(async (arg: any) => {
      if (Array.isArray(arg)) {
        return Promise.all(arg);
      }
      return arg(prisma);
    }),
    ...overrides,
  };
  return { prisma, booking };
}

describe('BookingService', () => {
  let service: any;
  let prisma: any;

  beforeEach(async () => {
    const { prisma: p } = makePrisma();
    prisma = p;
    const module = await Test.createTestingModule({
      providers: [
        BookingService,
        { provide: PrismaService, useValue: p },
      ],
    }).compile();
    service = module.get(BookingService);
  });

  it('mengembalikan daftar pemesanan dengan pagination default', async () => {
    prisma.booking.findMany.mockResolvedValue([booking]);
    prisma.booking.count.mockResolvedValue(1);

    const result = await service.listBookings({});

    expect(result.data).toHaveLength(1);
    expect(result.data[0].id).toBe('bkg_1');
    expect(result.data[0].seekerName).toBe('Siti');
    expect(result.data[0].teacherName).toBe('Budi');
    expect(result.data[0].subjectName).toBe('Matematika');
    expect(result.data[0].status).toBe('MENUNGGU_KONFIRMASI');
    expect(result.meta).toEqual({ page: 1, limit: 10, total: 1 });
    expect(prisma.booking.findMany).toHaveBeenCalledWith({
      where: {},
      include: BOOKING_INCLUDE,
      orderBy: { createdAt: 'desc' },
      skip: 0,
      take: 10,
    });
    expect(prisma.booking.count).toHaveBeenCalledWith({ where: {} });
  });

  it('mengfilter berdasarkan status, teacherId, dan seekerId', async () => {
    prisma.booking.findMany.mockResolvedValue([]);
    prisma.booking.count.mockResolvedValue(0);

    await service.listBookings({
      status: 'DITERIMA',
      teacherId: 'tp_teacher_1',
      seekerId: 'u_seeker_1',
      page: '2',
      limit: '5',
    });

    expect(prisma.booking.findMany).toHaveBeenCalledWith({
      where: {
        status: 'DITERIMA',
        teacherId: 'tp_teacher_1',
        seekerId: 'u_seeker_1',
      },
      include: BOOKING_INCLUDE,
      orderBy: { createdAt: 'desc' },
      skip: 5,
      take: 5,
    });
    expect(prisma.booking.count).toHaveBeenCalledWith({
      where: {
        status: 'DITERIMA',
        teacherId: 'tp_teacher_1',
        seekerId: 'u_seeker_1',
      },
    });
  });

  it('mengfilter berdasarkan tanggal createdAt zona Asia/Jakarta', async () => {
    prisma.booking.findMany.mockResolvedValue([]);
    prisma.booking.count.mockResolvedValue(0);

    await service.listBookings({ date: '2026-12-05' });

    expect(prisma.booking.findMany).toHaveBeenCalledWith({
      where: {
        createdAt: {
          gte: new Date('2026-12-05T00:00:00+07:00'),
          lte: new Date('2026-12-05T23:59:59.999+07:00'),
        },
      },
      include: BOOKING_INCLUDE,
      orderBy: { createdAt: 'desc' },
      skip: 0,
      take: 10,
    });
  });

  it('melempar VALIDATION_ERROR saat format tanggal tidak valid', async () => {
    await expect(service.listBookings({ date: '05-12-2026' })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      status: HttpStatus.UNPROCESSABLE_ENTITY,
    });
  });

  it('melempar VALIDATION_ERROR saat status tidak valid', async () => {
    await expect(
      service.listBookings({ status: 'DRAFT' as any }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      status: HttpStatus.UNPROCESSABLE_ENTITY,
    });
  });

  it('membatasi limit maksimal ke 100', async () => {
    prisma.booking.findMany.mockResolvedValue([]);
    prisma.booking.count.mockResolvedValue(0);

    await service.listBookings({ limit: '999' });
    expect(prisma.booking.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: 100 }),
    );
  });
});