import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma.service.js';
import { TeacherMatchError } from './teacher-match.exception.js';
import type { Prisma } from '../../generated/prisma/client.js';
import type {
  MatchDay,
  MatchJenjang,
  TeacherMatchDetail,
  TeacherMatchRequest,
  TeacherMatchResponse,
} from './dto/index.js';

type MatchRow = Prisma.TeacherProfileGetPayload<{
  include: {
    user: true;
    subjects: { include: { subject: true } };
    availabilities: true;
  };
}>;

interface ParsedMatchRequest {
  jenjang: MatchJenjang;
  subjectId: string;
  latitude: number;
  longitude: number;
  excludeTeacherIds: string[];
}

const MATCH_INCLUDE = {
  user: true,
  subjects: { include: { subject: true } },
  availabilities: true,
} as const;

const JENJANG_VALUES: readonly MatchJenjang[] = ['SD', 'SMP', 'SMA_SMK'];

const DAY_ORDER: Record<MatchDay, number> = {
  SENIN: 0,
  SELASA: 1,
  RABU: 2,
  KAMIS: 3,
  JUMAT: 4,
  SABTU: 5,
  MINGGU: 6,
};

const EARTH_RADIUS_KM = 6371;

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

@Injectable()
export class TeacherMatchService {
  constructor(private readonly prisma: PrismaService) {}

  async matchTeacher(body: TeacherMatchRequest): Promise<TeacherMatchResponse> {
    const request = this.parseRequest(body);

    const subject = await this.prisma.subject.findUnique({
      where: { id: request.subjectId },
      select: { id: true },
    });

    if (!subject) {
      throw new TeacherMatchError(
        'VALIDATION_ERROR',
        `Mata pelajaran dengan id "${request.subjectId}" tidak ditemukan`,
      );
    }

    const rows = await this.prisma.teacherProfile.findMany({
      where: {
        verificationStatus: 'TERVERIFIKASI',
        user: { is: { isActive: true } },
        hourlyRate: { not: null },
        baseLatitude: { not: null },
        baseLongitude: { not: null },
        ...(request.excludeTeacherIds.length > 0
          ? { id: { notIn: request.excludeTeacherIds } }
          : {}),
        subjects: {
          some: {
            subjectId: request.subjectId,
            jenjang: request.jenjang,
          },
        },
      },
      include: MATCH_INCLUDE,
    });

    const candidates = rows
      .map((profile) => {
        const distanceKm = haversineKm(
          request.latitude,
          request.longitude,
          profile.baseLatitude as number,
          profile.baseLongitude as number,
        );

        return { profile, distanceKm };
      })
      .filter((candidate) => candidate.distanceKm <= candidate.profile.serviceRadiusKm);

    if (candidates.length === 0) {
      throw new TeacherMatchError(
        'NO_TEACHER_AVAILABLE',
        'Belum ada pengajar yang tersedia.',
        404,
      );
    }

    candidates.sort((a, b) => {
      const distanceDiff = a.distanceKm - b.distanceKm;
      if (Math.abs(distanceDiff) > 1e-9) {
        return distanceDiff;
      }

      const rateA = a.profile.hourlyRate ?? Number.POSITIVE_INFINITY;
      const rateB = b.profile.hourlyRate ?? Number.POSITIVE_INFINITY;
      return rateA - rateB;
    });

    const selected = candidates[0];

    return {
      data: {
        teacher: this.toDetail(selected.profile),
        distanceKm: Math.round(selected.distanceKm * 100) / 100,
      },
    };
  }

  private parseRequest(body: TeacherMatchRequest): ParsedMatchRequest {
    if (body === null || typeof body !== 'object') {
      throw new TeacherMatchError(
        'VALIDATION_ERROR',
        'Body permintaan tidak valid',
      );
    }

    const jenjang = body.jenjang;
    if (!JENJANG_VALUES.includes(jenjang)) {
      throw new TeacherMatchError(
        'VALIDATION_ERROR',
        `jenjang harus salah satu dari ${JENJANG_VALUES.join(', ')}`,
      );
    }

    if (typeof body.subjectId !== 'string' || body.subjectId.trim() === '') {
      throw new TeacherMatchError(
        'VALIDATION_ERROR',
        'subjectId wajib diisi',
      );
    }

    const subjectId = body.subjectId.trim();

    const latitude = this.coordinate(body.latitude, 'latitude', 90);
    const longitude = this.coordinate(body.longitude, 'longitude', 180);

    return {
      jenjang,
      subjectId,
      latitude,
      longitude,
      excludeTeacherIds: this.parseExcluded(body.excludeTeacherIds),
    };
  }

  private coordinate(
    value: unknown,
    label: string,
    limit: number,
  ): number {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new TeacherMatchError(
        'VALIDATION_ERROR',
        `${label} wajib berupa angka`,
      );
    }

    if (value < -limit || value > limit) {
      throw new TeacherMatchError(
        'VALIDATION_ERROR',
        `${label} harus antara -${limit} dan ${limit}`,
      );
    }

    return value;
  }

  private parseExcluded(value: unknown): string[] {
    if (value === undefined) {
      return [];
    }

    if (!Array.isArray(value)) {
      throw new TeacherMatchError(
        'VALIDATION_ERROR',
        'excludeTeacherIds wajib berupa array',
      );
    }

    const excluded = new Set<string>();

    for (const raw of value) {
      if (typeof raw !== 'string' || raw.trim() === '') {
        throw new TeacherMatchError(
          'VALIDATION_ERROR',
          'excludeTeacherIds harus berisi id pengajar',
        );
      }
      excluded.add(raw.trim());
    }

    return [...excluded];
  }

  private toDetail(profile: MatchRow): TeacherMatchDetail {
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
      areaLabel: null,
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
