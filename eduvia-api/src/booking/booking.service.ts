import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma.service.js';
import { BookingError } from './booking.exception.js';
import { Prisma } from '../generated/prisma/client.js';
import type {
  BookingDetail,
  BookingListResponse,
  BookingQuoteResponse,
  BookingStatus,
  CreateBookingRequest,
  BookingQuoteRequest,
  Jenjang,
  ListBookingsQuery,
  RejectBookingRequest,
  SeekerBooking,
  TeacherBooking,
  TeacherBookingResponse,
  SeekerBookingResponse,
  BookingDetailResponse,
} from './dto/index.js';

type Tx = Prisma.TransactionClient;

type BookingWithRelations = Prisma.BookingGetPayload<{
  include: {
    seeker: { select: { id: true, name: true } };
    teacher: {
      select: {
        id: true,
        areaLabel: true,
        baseLatitude: true,
        baseLongitude: true,
        user: { select: { id: true, name: true } },
      },
    };
    subject: { select: { id: true, name: true } };
  };
}>;

const BOOKING_INCLUDE = {
  seeker: { select: { id: true, name: true } },
  teacher: {
    select: {
      id: true,
      areaLabel: true,
      baseLatitude: true,
      baseLongitude: true,
      user: { select: { id: true, name: true } },
    },
  },
  subject: { select: { id: true, name: true } },
} as const;

const TEACHER_INCLUDE = {
  user: { select: { id: true, name: true, isActive: true } },
  subjects: { select: { subjectId: true, jenjang: true } },
  availabilities: { select: { day: true, date: true, startTime: true, endTime: true } },
} as const;

const DEFAULT_LIMIT = 10;
const DEFAULT_PAGE = 1;
const MAX_LIMIT = 100;
const TIMEZONE_OFFSET_MS = 7 * 60 * 60 * 1000; // Asia/Jakarta (UTC+7)
const EARTH_RADIUS_KM = 6371;
const JENJANG_VALUES: readonly Jenjang[] = ['SD', 'SMP', 'SMA_SMK'];
const DAY_FROM_JS = [
  'MINGGU',
  'SENIN',
  'SELASA',
  'RABU',
  'KAMIS',
  'JUMAT',
  'SABTU',
] as const;

const AKTIF_STATUSES: BookingStatus[] = ['MENUNGGU_KONFIRMASI', 'DITERIMA'];
const RIWAYAT_STATUSES: BookingStatus[] = ['DITOLAK', 'SELESAI', 'DIBATALKAN'];

function haversineKm(
  latitudeA: number,
  longitudeA: number,
  latitudeB: number,
  longitudeB: number,
): number {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const deltaLatitude = toRadians(latitudeB - latitudeA);
  const deltaLongitude = toRadians(longitudeB - longitudeA);
  const a =
    Math.sin(deltaLatitude / 2) ** 2 +
    Math.cos(toRadians(latitudeA)) *
      Math.cos(toRadians(latitudeB)) *
      Math.sin(deltaLongitude / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

function jakartaParts(value: Date): {
  day: (typeof DAY_FROM_JS)[number];
  hour: number;
  minute: number;
} {
  const shifted = new Date(value.getTime() + TIMEZONE_OFFSET_MS);
  return {
    day: DAY_FROM_JS[shifted.getUTCDay()],
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
  };
}

function toClock(hour: number, minute: number): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function addHours(value: Date, hours: number): Date {
  return new Date(value.getTime() + hours * 60 * 60 * 1000);
}

function jakartaDate(value: Date): string {
  const shifted = new Date(value.getTime() + TIMEZONE_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const day = String(shifted.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

@Injectable()
export class BookingService {
  private readonly logger = new Logger(BookingService.name);

  constructor(private readonly prisma: PrismaService) {}

  /* ---------------------------------------------------------------- */
  /* QUOTE                                                            */
  /* ---------------------------------------------------------------- */
  async quote(
    _userId: string,
    body: BookingQuoteRequest,
  ): Promise<BookingQuoteResponse> {
    const teacherId = this.requireString(body?.teacherId, 'teacherId');
    const durationHours = this.parseDuration(body?.durationHours);
    const latitude = this.coordinate(body?.latitude, 'latitude', 90);
    const longitude = this.coordinate(body?.longitude, 'longitude', 180);

    const profile = await this.prisma.teacherProfile.findUnique({
      where: { id: teacherId },
      select: {
        hourlyRate: true,
        baseLatitude: true,
        baseLongitude: true,
        serviceRadiusKm: true,
        verificationStatus: true,
        isAcceptingBookings: true,
        user: { select: { isActive: true } },
      },
    });

    if (!profile) {
      throw new BookingError('NOT_FOUND', 'Pengajar tidak ditemukan', 404);
    }

    this.assertBookable(profile);

    const distanceKm = this.distanceOrThrow(
      latitude,
      longitude,
      profile.baseLatitude,
      profile.baseLongitude,
      profile.serviceRadiusKm,
    );

    const hourlyRate = profile.hourlyRate as number;
    const transportFee = 0;
    const totalPrice = hourlyRate * durationHours + transportFee;

    return {
      data: {
        hourlyRate,
        durationHours,
        transportFee,
        totalPrice,
        distanceKm: Math.round(distanceKm * 100) / 100,
      },
    };
  }

  /* ---------------------------------------------------------------- */
  /* CREATE                                                           */
  /* ---------------------------------------------------------------- */
  async create(
    userId: string,
    body: CreateBookingRequest,
  ): Promise<SeekerBookingResponse> {
    const teacherId = this.requireString(body?.teacherId, 'teacherId');
    const subjectId = this.requireString(body?.subjectId, 'subjectId');
    const jenjang = this.parseJenjang(body?.jenjang);
    const durationHours = this.parseDuration(body?.durationHours);
    const latitude = this.coordinate(body?.latitude, 'latitude', 90);
    const longitude = this.coordinate(body?.longitude, 'longitude', 180);
    const startAt = this.parseStartAt(body?.startAt);
    const addressNote = this.optionalText(body?.addressNote, 'addressNote', 300);

    const created = await this.prisma.$transaction(
      async (tx) => {
        const profile = await tx.teacherProfile.findUnique({
          where: { id: teacherId },
          include: TEACHER_INCLUDE,
        });

        if (!profile) {
          throw new BookingError('NOT_FOUND', 'Pengajar tidak ditemukan', 404);
        }

        this.assertBookable(profile);

        const offersSubject = profile.subjects.some(
          (item) => item.subjectId === subjectId && item.jenjang === jenjang,
        );
        if (!offersSubject) {
          throw new BookingError(
            'SUBJECT_NOT_OFFERED',
            'Pengajar tidak mengajar mata pelajaran dan jenjang tersebut',
          );
        }

        const distanceKm = this.distanceOrThrow(
          latitude,
          longitude,
          profile.baseLatitude,
          profile.baseLongitude,
          profile.serviceRadiusKm,
        );

        const endAt = addHours(startAt, durationHours);
        this.assertWithinAvailability(profile.availabilities, startAt, endAt);
        await this.assertNoConflict(tx, teacherId, startAt, endAt);

        const hourlyRate = profile.hourlyRate as number;
        const transportFee = 0;
        const totalPrice = hourlyRate * durationHours + transportFee;

        const row = await tx.booking.create({
          data: {
            seekerId: userId,
            teacherId,
            subjectId,
            jenjang,
            startAt,
            durationHours,
            latitude,
            longitude,
            distanceKm: Math.round(distanceKm * 100) / 100,
            addressNote,
            hourlyRateSnapshot: hourlyRate,
            transportFee,
            totalPrice,
            status: 'MENUNGGU_KONFIRMASI',
          },
          include: BOOKING_INCLUDE,
        });

        return row;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    ).catch((error: unknown) => {
      if (this.isWriteConflict(error)) {
        throw new BookingError(
          'SCHEDULE_CONFLICT',
          'Jadwal bentrok dengan pemesanan lain',
          409,
        );
      }
      throw error;
    });

    this.logger.log(`Booking dibuat: ${created.id} oleh ${userId}`);
    return { data: this.toSeekerBooking(created) };
  }

  /* ---------------------------------------------------------------- */
  /* LIST (SEEKER)                                                    */
  /* ---------------------------------------------------------------- */
  async listForSeeker(
    userId: string,
    query: ListBookingsQuery,
  ): Promise<BookingListResponse> {
    const where = this.buildListWhere('PENCARI', userId, query);
    const orderBy = this.buildOrderBy(query.tab);
    return this.list(userId, 'PENCARI', where, orderBy, query);
  }

  /* ---------------------------------------------------------------- */
  /* LIST (TEACHER)                                                   */
  /* ---------------------------------------------------------------- */
  async listForTeacher(
    userId: string,
    query: ListBookingsQuery,
  ): Promise<BookingListResponse> {
    const profile = await this.requireTeacherProfile(userId);
    const where = this.buildListWhere('PENGAJAR', profile.id, query);
    const orderBy = this.buildOrderBy(query.tab);
    return this.list(profile.id, 'PENGAJAR', where, orderBy, query);
  }

  /* ---------------------------------------------------------------- */
  /* DETAIL (cross-role)                                              */
  /* ---------------------------------------------------------------- */
  async getDetail(
    userId: string,
    role: string,
    bookingId: string,
  ): Promise<BookingDetailResponse> {
    const row = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: BOOKING_INCLUDE,
    });

    if (!row) {
      throw new BookingError('NOT_FOUND', 'Booking tidak ditemukan', 404);
    }

    if (role === 'ADMIN') {
      return { data: this.toSeekerBooking(row) };
    }

    if (role === 'PENCARI') {
      if (row.seekerId !== userId) {
        throw new BookingError('NOT_FOUND', 'Booking tidak ditemukan', 404);
      }
      return { data: this.toSeekerBooking(row) };
    }

    if (role === 'PENGAJAR') {
      const profile = await this.prisma.teacherProfile.findUnique({
        where: { userId },
        select: { id: true },
      });
      if (!profile || row.teacherId !== profile.id) {
        throw new BookingError('NOT_FOUND', 'Booking tidak ditemukan', 404);
      }
      return { data: this.toTeacherBooking(row) };
    }

    throw new BookingError('NOT_FOUND', 'Booking tidak ditemukan', 404);
  }

  /* ---------------------------------------------------------------- */
  /* CANCEL (SEEKER)                                                  */
  /* ---------------------------------------------------------------- */
  async cancel(userId: string, bookingId: string): Promise<SeekerBookingResponse> {
    const row = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: BOOKING_INCLUDE,
    });

    if (!row || row.seekerId !== userId) {
      throw new BookingError('NOT_FOUND', 'Booking tidak ditemukan', 404);
    }

    if (row.status !== 'MENUNGGU_KONFIRMASI') {
      throw new BookingError(
        'INVALID_STATUS_TRANSITION',
        'Hanya booking berstatus MENUNGGU_KONFIRMASI yang dapat dibatalkan',
        409,
      );
    }

    const updated = await this.prisma.booking.update({
      where: { id: bookingId },
      data: { status: 'DIBATALKAN', respondedAt: new Date() },
      include: BOOKING_INCLUDE,
    });

    this.logger.log(`Booking dibatalkan: ${bookingId} oleh ${userId}`);
    return { data: this.toSeekerBooking(updated) };
  }

  /* ---------------------------------------------------------------- */
  /* ACCEPT (TEACHER)                                                 */
  /* ---------------------------------------------------------------- */
  async accept(userId: string, bookingId: string): Promise<TeacherBookingResponse> {
    const profile = await this.requireTeacherProfile(userId);

    const result = await this.prisma
      .$transaction(
        async (tx) => {
          const row = await tx.booking.findUnique({ where: { id: bookingId } });
          if (!row || row.teacherId !== profile.id) {
            throw new BookingError('NOT_FOUND', 'Booking tidak ditemukan', 404);
          }
          if (row.status !== 'MENUNGGU_KONFIRMASI') {
            throw new BookingError(
              'INVALID_STATUS_TRANSITION',
              'Hanya booking berstatus MENUNGGU_KONFIRMASI yang dapat diterima',
              409,
            );
          }

          const endAt = addHours(row.startAt, row.durationHours);
          await this.assertNoConflict(tx, profile.id, row.startAt, endAt, bookingId);

          const updated = await tx.booking.updateMany({
            where: { id: bookingId, status: 'MENUNGGU_KONFIRMASI' },
            data: { status: 'DITERIMA', respondedAt: new Date() },
          });

          if (updated.count === 0) {
            throw new BookingError(
              'INVALID_STATUS_TRANSITION',
              'Status booking berubah, silakan muat ulang',
              409,
            );
          }

          const fresh = await tx.booking.findUnique({
            where: { id: bookingId },
            include: BOOKING_INCLUDE,
          });
          return fresh as BookingWithRelations;
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      )
      .catch((error: unknown) => {
        if (this.isWriteConflict(error)) {
          throw new BookingError(
            'SCHEDULE_CONFLICT',
            'Jadwal bentrok dengan pemesanan lain',
            409,
          );
        }
        throw error;
      });

    this.logger.log(`Booking diterima: ${bookingId} oleh ${profile.id}`);
    return { data: this.toTeacherBooking(result) };
  }

  /* ---------------------------------------------------------------- */
  /* REJECT (TEACHER)                                                 */
  /* ---------------------------------------------------------------- */
  async reject(
    userId: string,
    bookingId: string,
    body: RejectBookingRequest,
  ): Promise<TeacherBookingResponse> {
    const profile = await this.requireTeacherProfile(userId);

    const row = await this.prisma.booking.findUnique({ where: { id: bookingId } });
    if (!row || row.teacherId !== profile.id) {
      throw new BookingError('NOT_FOUND', 'Booking tidak ditemukan', 404);
    }
    if (row.status !== 'MENUNGGU_KONFIRMASI') {
      throw new BookingError(
        'INVALID_STATUS_TRANSITION',
        'Hanya booking berstatus MENUNGGU_KONFIRMASI yang dapat ditolak',
        409,
      );
    }

    const reason = this.optionalText(body?.reason, 'reason', 300);

    const updated = await this.prisma.booking.update({
      where: { id: bookingId },
      data: { status: 'DITOLAK', respondedAt: new Date(), rejectionReason: reason },
      include: BOOKING_INCLUDE,
    });

    this.logger.log(`Booking ditolak: ${bookingId} oleh ${profile.id}`);
    return { data: this.toTeacherBooking(updated) };
  }

  /* ---------------------------------------------------------------- */
  /* COMPLETE (TEACHER)                                               */
  /* ---------------------------------------------------------------- */
  async complete(userId: string, bookingId: string): Promise<TeacherBookingResponse> {
    const profile = await this.requireTeacherProfile(userId);

    const row = await this.prisma.booking.findUnique({ where: { id: bookingId } });
    if (!row || row.teacherId !== profile.id) {
      throw new BookingError('NOT_FOUND', 'Booking tidak ditemukan', 404);
    }
    if (row.status !== 'DITERIMA') {
      throw new BookingError(
        'INVALID_STATUS_TRANSITION',
        'Hanya booking berstatus DITERIMA yang dapat diselesaikan',
        409,
      );
    }
    if (Date.now() <= row.startAt.getTime()) {
      throw new BookingError(
        'SESSION_NOT_STARTED',
        'Sesi belum dimulai, tidak dapat diselesaikan',
      );
    }

    const updated = await this.prisma.booking.update({
      where: { id: bookingId },
      data: { status: 'SELESAI' },
      include: BOOKING_INCLUDE,
    });

    this.logger.log(`Booking selesai: ${bookingId} oleh ${profile.id}`);
    return { data: this.toTeacherBooking(updated) };
  }

  /* ================================================================ */
  /* HELPERS                                                          */
  /* ================================================================ */

  private async list(
    _id: string,
    _role: string,
    where: Prisma.BookingWhereInput,
    orderBy: Prisma.BookingOrderByWithRelationInput,
    query: ListBookingsQuery,
  ): Promise<BookingListResponse> {
    const take = Math.max(
      1,
      Math.min(parseInt(query.limit ?? '', 10) || DEFAULT_LIMIT, MAX_LIMIT),
    );
    const page = Math.max(1, parseInt(query.page ?? '', 10) || DEFAULT_PAGE);
    const skip = (page - 1) * take;

    const [rows, total] = await this.prisma.$transaction([
      this.prisma.booking.findMany({
        where,
        include: BOOKING_INCLUDE,
        orderBy,
        skip,
        take,
      }),
      this.prisma.booking.count({ where }),
    ]);

    const data: BookingDetail[] = rows.map((row) =>
      _role === 'PENGAJAR' ? this.toTeacherBooking(row) : this.toSeekerBooking(row),
    );

    return { data, meta: { page, limit: take, total } };
  }

  private buildListWhere(
    role: 'PENCARI' | 'PENGAJAR',
    ownerId: string,
    query: ListBookingsQuery,
  ): Prisma.BookingWhereInput {
    const where: Prisma.BookingWhereInput =
      role === 'PENCARI' ? { seekerId: ownerId } : { teacherId: ownerId };

    const tabStatuses = query.tab
      ? query.tab === 'aktif'
        ? AKTIF_STATUSES
        : RIWAYAT_STATUSES
      : undefined;

    if (tabStatuses) {
      where.status = { in: tabStatuses };
    }

    if (query.status) {
      const status = this.parseStatus(query.status);
      where.status = tabStatuses
        ? { in: tabStatuses.filter((item) => item === status) }
        : status;
    }

    return where;
  }

  private buildOrderBy(
    tab: ListBookingsQuery['tab'],
  ): Prisma.BookingOrderByWithRelationInput {
    return tab === 'riwayat'
      ? { startAt: 'desc' }
      : { startAt: 'asc' };
  }

  private async requireTeacherProfile(
    userId: string,
  ): Promise<{ id: string }> {
    const profile = await this.prisma.teacherProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!profile) {
      throw new BookingError('NOT_FOUND', 'Profil pengajar tidak ditemukan', 404);
    }
    return profile;
  }

  private assertBookable(profile: {
    hourlyRate: number | null;
    baseLatitude: number | null;
    baseLongitude: number | null;
    verificationStatus: string;
    isAcceptingBookings: boolean;
    user: { isActive: boolean };
  }): void {
    const notBookable =
      !profile.user.isActive ||
      profile.verificationStatus !== 'TERVERIFIKASI' ||
      !profile.isAcceptingBookings ||
      profile.hourlyRate === null ||
      profile.baseLatitude === null ||
      profile.baseLongitude === null;

    if (notBookable) {
      throw new BookingError(
        'TEACHER_NOT_BOOKABLE',
        'Pengajar belum dapat menerima pemesanan',
      );
    }
  }

  private distanceOrThrow(
    latitude: number,
    longitude: number,
    baseLatitude: number | null,
    baseLongitude: number | null,
    serviceRadiusKm: number,
  ): number {
    const distanceKm = haversineKm(
      latitude,
      longitude,
      baseLatitude as number,
      baseLongitude as number,
    );
    if (distanceKm > serviceRadiusKm) {
      throw new BookingError(
        'OUT_OF_SERVICE_AREA',
        'Lokasi Anda di luar area layanan pengajar',
      );
    }
    return distanceKm;
  }

  private assertWithinAvailability(
    availabilities: Array<{
      day: string;
      date: string | null;
      startTime: string;
      endTime: string;
    }>,
    startAt: Date,
    endAt: Date,
  ): void {
    const start = jakartaParts(startAt);
    const end = jakartaParts(endAt);

    if (start.day !== end.day) {
      throw new BookingError(
        'OUTSIDE_AVAILABILITY',
        'Rentang jadwal harus berada dalam satu hari yang sama',
      );
    }

    const startTime = toClock(start.hour, start.minute);
    const endTime = toClock(end.hour, end.minute);
    const startDate = jakartaDate(startAt);

    const matched = availabilities.some((slot) => {
      if (slot.startTime > startTime || endTime > slot.endTime) {
        return false;
      }
      // Slot bertanggal hanya berlaku pada tanggal tersebut; slot tanpa
      // tanggal berlaku berulang pada hari yang sama.
      if (slot.date) {
        return slot.date === startDate;
      }
      return slot.day === start.day;
    });

    if (!matched) {
      throw new BookingError(
        'OUTSIDE_AVAILABILITY',
        'Jadwal pemesanan di luar ketersediaan pengajar',
      );
    }
  }

  private async assertNoConflict(
    tx: Tx,
    teacherId: string,
    startAt: Date,
    endAt: Date,
    excludeId?: string,
  ): Promise<void> {
    const existing = await tx.booking.findMany({
      where: {
        teacherId,
        status: 'DITERIMA',
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true, startAt: true, durationHours: true },
    });

    const conflict = existing.some((item) => {
      const existingStart = item.startAt.getTime();
      const existingEnd = addHours(item.startAt, item.durationHours).getTime();
      return existingStart < endAt.getTime() && startAt.getTime() < existingEnd;
    });

    if (conflict) {
      throw new BookingError(
        'SCHEDULE_CONFLICT',
        'Jadwal bentrok dengan pemesanan lain',
        409,
      );
    }
  }

  private parseStartAt(value: unknown): Date {
    if (typeof value !== 'string' || value.trim() === '') {
      throw new BookingError('VALIDATION_ERROR', 'startAt wajib diisi');
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      throw new BookingError('VALIDATION_ERROR', 'startAt tidak valid');
    }
    if (date.getTime() <= Date.now()) {
      throw new BookingError('VALIDATION_ERROR', 'startAt harus di masa depan');
    }
    return date;
  }

  private parseDuration(value: unknown): number {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new BookingError('VALIDATION_ERROR', 'durationHours harus berupa angka');
    }
    const hours = Math.round(value);
    if (hours < 1 || hours > 24) {
      throw new BookingError(
        'VALIDATION_ERROR',
        'durationHours harus antara 1 dan 24',
      );
    }
    return hours;
  }

  private parseJenjang(value: unknown): Jenjang {
    if (!JENJANG_VALUES.includes(value as Jenjang)) {
      throw new BookingError(
        'VALIDATION_ERROR',
        `jenjang harus salah satu dari ${JENJANG_VALUES.join(', ')}`,
      );
    }
    return value as Jenjang;
  }

  private parseStatus(value: unknown): BookingStatus {
    const statuses: BookingStatus[] = [
      'MENUNGGU_KONFIRMASI',
      'DITERIMA',
      'DITOLAK',
      'SELESAI',
      'DIBATALKAN',
    ];
    if (!statuses.includes(value as BookingStatus)) {
      throw new BookingError(
        'VALIDATION_ERROR',
        `status tidak valid. Nilai yang diizinkan: ${statuses.join(', ')}`,
      );
    }
    return value as BookingStatus;
  }

  private coordinate(
    value: unknown,
    label: string,
    limit: number,
  ): number {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new BookingError('VALIDATION_ERROR', `${label} wajib berupa angka`);
    }
    if (value < -limit || value > limit) {
      throw new BookingError(
        'VALIDATION_ERROR',
        `${label} harus antara -${limit} dan ${limit}`,
      );
    }
    return value;
  }

  private requireString(value: unknown, label: string): string {
    if (typeof value !== 'string' || value.trim() === '') {
      throw new BookingError('VALIDATION_ERROR', `${label} wajib diisi`);
    }
    return value.trim();
  }

  private optionalText(
    value: unknown,
    label: string,
    maxLength: number,
  ): string | null {
    if (value === undefined || value === null) {
      return null;
    }
    if (typeof value !== 'string') {
      throw new BookingError('VALIDATION_ERROR', `${label} harus berupa teks`);
    }
    const text = value.trim();
    if (text === '') {
      return null;
    }
    if (text.length > maxLength) {
      throw new BookingError(
        'VALIDATION_ERROR',
        `${label} maksimal ${maxLength} karakter`,
      );
    }
    return text;
  }

  private isWriteConflict(error: unknown): boolean {
    return (
      error !== null &&
      typeof error === 'object' &&
      (error as { code?: string }).code === 'P2034'
    );
  }

  private toSeekerBooking(row: BookingWithRelations): SeekerBooking {
    return {
      id: row.id,
      status: row.status,
      subject: { id: row.subject.id, name: row.subject.name },
      jenjang: row.jenjang,
      startAt: row.startAt.toISOString(),
      durationHours: row.durationHours,
      distanceKm: row.distanceKm,
      hourlyRateSnapshot: row.hourlyRateSnapshot,
      transportFee: row.transportFee,
      totalPrice: row.totalPrice,
      respondedAt: row.respondedAt?.toISOString() ?? null,
      rejectionReason: row.rejectionReason,
      createdAt: row.createdAt.toISOString(),
      teacher: {
        id: row.teacher.id,
        name: row.teacher.user.name,
        areaLabel: null,
      },
      location: {
        latitude: row.latitude,
        longitude: row.longitude,
        addressNote: row.addressNote,
      },
    };
  }

  private toTeacherBooking(row: BookingWithRelations): TeacherBooking {
    const showLocation =
      row.status === 'MENUNGGU_KONFIRMASI' || row.status === 'DITERIMA';
    const location = showLocation
      ? {
          latitude: row.latitude,
          longitude: row.longitude,
          addressNote: row.addressNote,
        }
      : null;

    const teacherLocation =
      typeof row.teacher.baseLatitude === 'number' &&
      typeof row.teacher.baseLongitude === 'number'
        ? {
            latitude: row.teacher.baseLatitude,
            longitude: row.teacher.baseLongitude,
            addressNote: row.teacher.areaLabel ?? null,
          }
        : null;

    return {
      id: row.id,
      status: row.status,
      subject: { id: row.subject.id, name: row.subject.name },
      jenjang: row.jenjang,
      startAt: row.startAt.toISOString(),
      durationHours: row.durationHours,
      distanceKm: row.distanceKm,
      hourlyRateSnapshot: row.hourlyRateSnapshot,
      transportFee: row.transportFee,
      totalPrice: row.totalPrice,
      respondedAt: row.respondedAt?.toISOString() ?? null,
      rejectionReason: row.rejectionReason,
      createdAt: row.createdAt.toISOString(),
      seeker: { id: row.seeker.id, name: row.seeker.name },
      location,
      teacherLocation,
    };
  }
}