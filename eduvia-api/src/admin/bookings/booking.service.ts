import {
  Injectable,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma.service.js';
import { BookingError } from './booking.exception.js';
import type {
  ListAdminBookingsQuery,
  AdminBookingListResponse,
  AdminBookingListItem,
} from './dto/index.js';

const DEFAULT_LIMIT = 10;
const DEFAULT_PAGE = 1;
const MAX_LIMIT = 100;
const TIMEZONE_OFFSET = '+07:00'; // Asia/Jakarta

const VALID_STATUSES = [
  'MENUNGGU_KONFIRMASI',
  'DITERIMA',
  'DITOLAK',
  'SELESAI',
  'DIBATALKAN',
] as const;

@Injectable()
export class BookingService {
  private readonly logger = new Logger(BookingService.name);

  constructor(private readonly prisma: PrismaService) {}

  async listBookings(
    query: ListAdminBookingsQuery,
  ): Promise<AdminBookingListResponse> {
    const {
      date,
      status,
      teacherId,
      seekerId,
      page = String(DEFAULT_PAGE),
      limit = String(DEFAULT_LIMIT),
    } = query;

    const take = Math.max(1, Math.min(parseInt(limit, 10) || DEFAULT_LIMIT, MAX_LIMIT));
    const skip =
      (Math.max(1, parseInt(page, 10) || DEFAULT_PAGE) - 1) * take;

    const where: Record<string, unknown> = {};

    if (status !== undefined && status !== null) {
      if (!VALID_STATUSES.includes(status as any)) {
        throw new BookingError(
          'VALIDATION_ERROR',
          `Status tidak valid. Nilai yang diizinkan: ${VALID_STATUSES.join(', ')}`,
        );
      }
      where.status = status;
    }

    if (teacherId) {
      where.teacherId = teacherId;
    }

    if (seekerId) {
      where.seekerId = seekerId;
    }

    if (date) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        throw new BookingError(
          'VALIDATION_ERROR',
          'Format tanggal tidak valid. Gunakan YYYY-MM-DD (zona Asia/Jakarta).',
        );
      }
      const parsed = new Date(`${date}T00:00:00${TIMEZONE_OFFSET}`);
      if (isNaN(parsed.getTime())) {
        throw new BookingError('VALIDATION_ERROR', 'Tanggal tidak valid.');
      }
      const startOfDay = new Date(`${date}T00:00:00${TIMEZONE_OFFSET}`);
      const endOfDay = new Date(`${date}T23:59:59.999${TIMEZONE_OFFSET}`);
      where.createdAt = {
        gte: startOfDay,
        lte: endOfDay,
      };
    }

    const [bookings, total] = await this.prisma.$transaction([
      this.prisma.booking.findMany({
        where,
        include: {
          seeker: { select: { id: true, name: true, email: true } },
          teacher: {
            select: {
              id: true,
              user: { select: { name: true, email: true } },
            },
          },
          subject: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      this.prisma.booking.count({ where }),
    ]);

    const data: AdminBookingListItem[] = bookings.map((b) => ({
      id: b.id,
      seekerId: b.seeker.id,
      seekerName: b.seeker.name,
      seekerEmail: b.seeker.email,
      teacherId: b.teacher.id,
      teacherName: b.teacher.user.name,
      teacherEmail: b.teacher.user.email,
      status: b.status as AdminBookingListItem['status'],
      subjectId: b.subject.id,
      subjectName: b.subject.name,
      jenjang: b.jenjang,
      startAt: b.startAt.toISOString(),
      durationHours: b.durationHours,
      totalPrice: b.totalPrice,
      createdAt: b.createdAt.toISOString(),
    }));

    return {
      data,
      meta: {
        page: Math.max(1, parseInt(page, 10) || DEFAULT_PAGE),
        limit: take,
        total,
      },
    };
  }
}
