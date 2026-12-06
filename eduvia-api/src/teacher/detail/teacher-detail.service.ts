import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma.service.js';
import { TeacherDetailError } from './teacher-detail.exception.js';
import type { Prisma } from '../../generated/prisma/client.js';
import type {
  DateAvailability,
  DateAvailabilityResponse,
  TeacherDetail,
  TeacherDetailDay,
  TeacherDetailResponse,
} from './dto/index.js';

type DetailRow = Prisma.TeacherProfileGetPayload<{
  include: {
    user: true;
    subjects: { include: { subject: true } };
    availabilities: true;
  };
}>;

const DETAIL_INCLUDE = {
  user: true,
  subjects: { include: { subject: true } },
  availabilities: true,
} as const;

const DAY_ORDER: Record<TeacherDetailDay, number> = {
  SENIN: 0,
  SELASA: 1,
  RABU: 2,
  KAMIS: 3,
  JUMAT: 4,
  SABTU: 5,
  MINGGU: 6,
};

const DAY_FROM_JS = [
  'MINGGU',
  'SENIN',
  'SELASA',
  'RABU',
  'KAMIS',
  'JUMAT',
  'SABTU',
] as const;

const EARTH_RADIUS_KM = 6371;
const TIMEZONE_OFFSET_MS = 7 * 60 * 60 * 1000; // Asia/Jakarta (UTC+7)
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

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

function clockToMinutes(clock: string): number {
  const [hour, minute] = clock.split(':');
  return Number(hour) * 60 + Number(minute);
}

function minutesToClock(minutes: number): string {
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

interface Coordinate {
  latitude: number;
  longitude: number;
}

@Injectable()
export class TeacherDetailService {
  constructor(private readonly prisma: PrismaService) {}

  async getTeacher(
    teacherId: string,
    role: string,
    coords?: Coordinate,
  ): Promise<TeacherDetailResponse> {
    const profile = await this.prisma.teacherProfile.findUnique({
      where: { id: teacherId },
      include: DETAIL_INCLUDE,
    });

    if (!profile) {
      throw new TeacherDetailError('NOT_FOUND', 'Pengajar tidak ditemukan');
    }

    // PENCARI hanya melihat pengajar TERVERIFIKASI; ADMIN melihat semua status.
    if (role === 'PENCARI' && profile.verificationStatus !== 'TERVERIFIKASI') {
      throw new TeacherDetailError('NOT_FOUND', 'Pengajar tidak ditemukan');
    }

    const detail = this.toDetail(profile);

    if (
      coords &&
      profile.baseLatitude !== null &&
      profile.baseLongitude !== null
    ) {
      const distanceKm = haversineKm(
        coords.latitude,
        coords.longitude,
        profile.baseLatitude,
        profile.baseLongitude,
      );
      detail.distanceKm = Math.round(distanceKm * 100) / 100;
    }

    return { data: detail };
  }

  async getAvailability(
    teacherId: string,
    date: string,
  ): Promise<DateAvailabilityResponse> {
    const parsed = this.parseDate(date);

    const profile = await this.prisma.teacherProfile.findUnique({
      where: { id: teacherId },
      include: DETAIL_INCLUDE,
    });

    if (!profile || profile.verificationStatus !== 'TERVERIFIKASI') {
      throw new TeacherDetailError('NOT_FOUND', 'Pengajar tidak ditemukan');
    }

    const day = parsed.day;
    const dayStartMs = parsed.dayStartMs;
    const dayEndMs = dayStartMs + 24 * 60 * 60 * 1000;

    const weekly = profile.availabilities
      .filter(
        (availability) =>
          (!availability.date && availability.day === day) ||
          (availability.date && availability.date === parsed.date),
      )
      .map((availability) => ({
        start: clockToMinutes(availability.startTime),
        end: clockToMinutes(availability.endTime),
      }))
      .sort((a, b) => a.start - b.start);

    const bookings = await this.prisma.booking.findMany({
      where: {
        teacherId,
        status: 'DITERIMA',
        startAt: { lt: new Date(dayEndMs) },
      },
      select: { startAt: true, durationHours: true },
    });

    const busy = bookings
      .map((booking) => {
        const startMs = booking.startAt.getTime();
        const endMs = startMs + booking.durationHours * 60 * 60 * 1000;
        return { startMs, endMs };
      })
      .filter((interval) => interval.endMs > dayStartMs && interval.startMs < dayEndMs)
      .map((interval) => ({
        start: Math.max(0, (interval.startMs - dayStartMs) / 60000),
        end: Math.min(24 * 60, (interval.endMs - dayStartMs) / 60000),
      }));

    const slots = this.subtractBusy(weekly, busy);

    const availability: DateAvailability = {
      date: parsed.date,
      day,
      slots: slots.map((slot) => ({
        startTime: minutesToClock(slot.start),
        endTime: minutesToClock(slot.end),
      })),
    };

    return { data: availability };
  }

  private parseDate(value: string): {
    date: string;
    day: TeacherDetailDay;
    dayStartMs: number;
  } {
    const match = DATE_PATTERN.exec(value);
    if (!match) {
      throw new TeacherDetailError(
        'VALIDATION_ERROR',
        'date wajib berformat YYYY-MM-DD',
        422,
      );
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    const dayOfMonth = Number(match[3]);
    const utcMidnight = new Date(
      Date.UTC(year, month - 1, dayOfMonth),
    );

    if (
      utcMidnight.getUTCFullYear() !== year ||
      utcMidnight.getUTCMonth() !== month - 1 ||
      utcMidnight.getUTCDate() !== dayOfMonth
    ) {
      throw new TeacherDetailError(
        'VALIDATION_ERROR',
        'date tidak valid',
        422,
      );
    }

    return {
      date: value,
      day: DAY_FROM_JS[utcMidnight.getUTCDay()],
      // Akhir hari di Jakarta = tengah malam UTC dikurangi offset.
      dayStartMs: utcMidnight.getTime() - TIMEZONE_OFFSET_MS,
    };
  }

  private subtractBusy(
    ranges: Array<{ start: number; end: number }>,
    busy: Array<{ start: number; end: number }>,
  ): Array<{ start: number; end: number }> {
    let remaining = ranges.map((range) => ({ ...range }));

    for (const block of busy) {
      const next: Array<{ start: number; end: number }> = [];

      for (const range of remaining) {
        // Tidak beririsan.
        if (block.end <= range.start || block.start >= range.end) {
          next.push(range);
          continue;
        }

        if (block.start > range.start) {
          next.push({ start: range.start, end: block.start });
        }
        if (block.end < range.end) {
          next.push({ start: block.end, end: range.end });
        }
      }

      remaining = next;
    }

    return remaining.filter((range) => range.end > range.start);
  }

  private toDetail(profile: DetailRow): TeacherDetail {
    const availabilities = [...profile.availabilities].sort((a, b) => {
      const dayDiff = DAY_ORDER[a.day] - DAY_ORDER[b.day];
      if (dayDiff !== 0) {
        return dayDiff;
      }
      return a.startTime < b.startTime
        ? -1
        : a.startTime > b.startTime
          ? 1
          : 0;
    });

    return {
      id: profile.id,
      name: profile.user.name,
      teacherType: profile.teacherType,
      bio: profile.bio,
      education: profile.education,
      experience: profile.experience,
      hourlyRate: profile.hourlyRate,
      areaLabel: profile.areaLabel,
      serviceRadiusKm: profile.serviceRadiusKm,
      verificationStatus: profile.verificationStatus,
      verifiedAt: profile.verifiedAt?.toISOString() ?? null,
      subjects: profile.subjects
        .map((teacherSubject) => ({
          subjectId: teacherSubject.subjectId,
          name: teacherSubject.subject.name,
          jenjang: teacherSubject.jenjang,
        }))
        .sort((a, b) => a.name.localeCompare(b.name)),
      availabilities: availabilities.map((availability) => ({
        day: availability.day,
        date: availability.date ?? null,
        startTime: availability.startTime,
        endTime: availability.endTime,
      })),
    };
  }
}