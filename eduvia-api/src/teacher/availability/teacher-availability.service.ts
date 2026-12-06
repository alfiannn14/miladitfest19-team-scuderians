import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma.service.js';
import { TeacherAvailabilityError } from './teacher-availability.exception.js';
import {
  AVAILABILITY_DAYS,
  type AvailabilityDay,
  type AvailabilityInput,
  type AvailabilityItem,
  type AvailabilityListResponse,
  type ReplaceAvailabilitiesRequest,
} from './dto/index.js';

/**
 * Format jam `HH:mm` (00:00 - 23:59), zona Asia/Jakarta.
 * Lihat `ClockTime` pada OpenAPI.
 */
const TIME_PATTERN = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const DAY_FROM_JS = [
  'MINGGU',
  'SENIN',
  'SELASA',
  'RABU',
  'KAMIS',
  'JUMAT',
  'SABTU',
] as const;

const DAY_ORDER = new Map<AvailabilityDay, number>(
  AVAILABILITY_DAYS.map((day, index) => [day, index]),
);

@Injectable()
export class TeacherAvailabilityService {
  private readonly logger = new Logger(TeacherAvailabilityService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getMyAvailabilities(
    userId: string,
  ): Promise<AvailabilityListResponse> {
    const profile = await this.requireProfile(userId);
    return this.listForProfile(profile.id);
  }

  async replaceMyAvailabilities(
    userId: string,
    body: ReplaceAvailabilitiesRequest,
  ): Promise<AvailabilityListResponse> {
    const profile = await this.requireProfile(userId);
    const items = this.parseItems(body);

    await this.prisma.$transaction(async (tx) => {
      await tx.availability.deleteMany({
        where: { teacherProfileId: profile.id },
      });

      if (items.length > 0) {
        await tx.availability.createMany({
          data: items.map((item) => ({
            teacherProfileId: profile.id,
            day: item.day,
            date: item.date ?? null,
            startTime: item.startTime,
            endTime: item.endTime,
          })),
        });
      }
    });

    this.logger.log(
      `Jadwal pengajar diperbarui: ${userId} (${items.length} slot)`,
    );

    return this.listForProfile(profile.id);
  }

  private async listForProfile(
    teacherProfileId: string,
  ): Promise<AvailabilityListResponse> {
    const rows = await this.prisma.availability.findMany({
      where: { teacherProfileId },
      select: { day: true, date: true, startTime: true, endTime: true },
    });

    const data: AvailabilityItem[] = rows
      .map((row) => ({
        day: row.day as AvailabilityDay,
        date: row.date ?? null,
        startTime: row.startTime,
        endTime: row.endTime,
      }))
      .sort((a, b) => {
        const dateDiff = (a.date ?? '').localeCompare(b.date ?? '');
        if (dateDiff !== 0) {
          return dateDiff;
        }
        const dayDiff = (DAY_ORDER.get(a.day) ?? 99) - (DAY_ORDER.get(b.day) ?? 99);
        if (dayDiff !== 0) {
          return dayDiff;
        }
        return a.startTime < b.startTime
          ? -1
          : a.startTime > b.startTime
            ? 1
            : 0;
      });

    return { data };
  }

  private async requireProfile(userId: string): Promise<{ id: string }> {
    const profile = await this.prisma.teacherProfile.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!profile) {
      throw new TeacherAvailabilityError(
        'NOT_FOUND',
        'Profil pengajar tidak ditemukan',
        404,
      );
    }

    return profile;
  }

  private parseItems(
    body: ReplaceAvailabilitiesRequest,
  ): AvailabilityInput[] {
    const items = body?.items;

    if (!Array.isArray(items)) {
      throw new TeacherAvailabilityError(
        'VALIDATION_ERROR',
        'items wajib berupa array',
      );
    }

    const parsed = items.map((raw, index) => {
      if (raw === null || typeof raw !== 'object') {
        throw new TeacherAvailabilityError(
          'VALIDATION_ERROR',
          `items[${index}] harus berupa objek`,
        );
      }

      const day = raw.day;
      if (!AVAILABILITY_DAYS.includes(day)) {
        throw new TeacherAvailabilityError(
          'VALIDATION_ERROR',
          `items[${index}].day harus salah satu dari ${AVAILABILITY_DAYS.join(', ')}`,
        );
      }

      const startTime = this.parseTime(
        raw.startTime,
        `items[${index}].startTime`,
      );
      const endTime = this.parseTime(raw.endTime, `items[${index}].endTime`);

      if (startTime >= endTime) {
        throw new TeacherAvailabilityError(
          'VALIDATION_ERROR',
          `items[${index}].startTime harus lebih awal dari endTime`,
        );
      }

      // Tanggal opsional: bila diisi, slot berlaku pada tanggal spesifik dan
      // hari diturunkan dari tanggal agar konsisten.
      const date = this.parseOptionalDate(raw.date, `items[${index}].date`);
      const resolvedDay = date ? this.dayFromDate(date) : day;

      return { day: resolvedDay, date, startTime, endTime };
    });

    this.assertNoOverlap(parsed);

    return parsed;
  }

  private parseOptionalDate(
    value: unknown,
    label: string,
  ): string | null {
    if (value === undefined || value === null || value === '') {
      return null;
    }

    if (typeof value !== 'string') {
      throw new TeacherAvailabilityError(
        'VALIDATION_ERROR',
        `${label} harus berformat YYYY-MM-DD`,
      );
    }

    const date = value.trim();
    const match = DATE_PATTERN.exec(date);
    if (!match) {
      throw new TeacherAvailabilityError(
        'VALIDATION_ERROR',
        `${label} harus berformat YYYY-MM-DD`,
      );
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    const dayOfMonth = Number(match[3]);
    const utc = new Date(Date.UTC(year, month - 1, dayOfMonth));

    if (
      utc.getUTCFullYear() !== year ||
      utc.getUTCMonth() !== month - 1 ||
      utc.getUTCDate() !== dayOfMonth
    ) {
      throw new TeacherAvailabilityError(
        'VALIDATION_ERROR',
        `${label} tidak valid`,
      );
    }

    return date;
  }

  private dayFromDate(date: string): AvailabilityDay {
    const [year, month, dayOfMonth] = date.split('-').map(Number);
    const utc = new Date(Date.UTC(year, month - 1, dayOfMonth));
    return DAY_FROM_JS[utc.getUTCDay()];
  }

  private parseTime(value: unknown, label: string): string {
    if (typeof value !== 'string') {
      throw new TeacherAvailabilityError(
        'VALIDATION_ERROR',
        `${label} harus berformat HH:mm`,
      );
    }

    const time = value.trim();
    if (!TIME_PATTERN.test(time)) {
      throw new TeacherAvailabilityError(
        'VALIDATION_ERROR',
        `${label} harus berformat HH:mm`,
      );
    }

    return time;
  }

  private assertNoOverlap(items: AvailabilityInput[]): void {
    const rangesByKey = new Map<
      string,
      { day: AvailabilityDay; ranges: Array<{ startTime: string; endTime: string }> }
    >();

    for (const item of items) {
      const key = `${item.day}|${item.date ?? 'weekly'}`;
      const entry = rangesByKey.get(key) ?? { day: item.day, ranges: [] };
      entry.ranges.push({ startTime: item.startTime, endTime: item.endTime });
      rangesByKey.set(key, entry);
    }

    for (const { day, ranges } of rangesByKey.values()) {
      ranges.sort((a, b) =>
        a.startTime < b.startTime ? -1 : a.startTime > b.startTime ? 1 : 0,
      );

      for (let index = 1; index < ranges.length; index += 1) {
        // Rentang bersambung (endTime == startTime berikutnya) diperbolehkan.
        if (ranges[index].startTime < ranges[index - 1].endTime) {
          throw new TeacherAvailabilityError(
            'VALIDATION_ERROR',
            `Jadwal pada hari ${day} tidak boleh bertumpuk`,
          );
        }
      }
    }
  }
}
