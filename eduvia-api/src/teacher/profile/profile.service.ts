import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma.service.js';
import { TeacherProfileError } from './profile.exception.js';
import type { Prisma } from '../../generated/prisma/client.js';
import type {
  UpdateTeacherProfileRequest,
  TeacherOwnProfile,
  TeacherProfileResponse,
  TeacherProfileSavedResponse,
  SearchRequirement,
} from './dto/index.js';

type ProfileWithRelations = Prisma.TeacherProfileGetPayload<{
  include: {
    user: true;
    subjects: { include: { subject: true } };
    availabilities: true;
  };
}>;

const PROFILE_INCLUDE = {
  user: true,
  subjects: { include: { subject: true } },
  availabilities: true,
} as const;

const MAX_TEXT_LENGTH = 1000;
const MAX_SHORT_TEXT_LENGTH = 255;
const MAX_HOURLY_RATE = 10_000_000;
const MIN_SERVICE_RADIUS_KM = 1;
const MAX_SERVICE_RADIUS_KM = 30;

const RATE_RANGES: Record<
  'SD' | 'SMP' | 'SMA_SMK',
  { min: number; max: number }
> = {
  SD: { min: 35_000, max: 60_000 },
  SMP: { min: 40_000, max: 75_000 },
  SMA_SMK: { min: 50_000, max: 100_000 },
};

@Injectable()
export class TeacherProfileService {
  private readonly logger = new Logger(TeacherProfileService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getMyProfile(userId: string): Promise<TeacherProfileResponse> {
    const profile = await this.loadProfile(userId);
    return { data: this.toOwnProfile(profile) };
  }

  async replaceMyProfile(
    userId: string,
    body: UpdateTeacherProfileRequest,
  ): Promise<TeacherProfileSavedResponse> {
    if (
      body?.hourlyRate === undefined ||
      body?.hourlyRate === null ||
      body?.baseLatitude === undefined ||
      body?.baseLatitude === null ||
      body?.baseLongitude === undefined ||
      body?.baseLongitude === null
    ) {
      throw new TeacherProfileError(
        'VALIDATION_ERROR',
        'hourlyRate, baseLatitude, dan baseLongitude wajib diisi',
      );
    }

    return this.applyUpdate(userId, body);
  }

  async updateMyProfile(
    userId: string,
    body: UpdateTeacherProfileRequest,
  ): Promise<TeacherProfileSavedResponse> {
    if (!this.hasKnownField(body)) {
      throw new TeacherProfileError(
        'VALIDATION_ERROR',
        'Tidak ada data yang diperbarui',
      );
    }

    return this.applyUpdate(userId, body);
  }

  private async applyUpdate(
    userId: string,
    body: UpdateTeacherProfileRequest,
  ): Promise<TeacherProfileSavedResponse> {
    await this.loadProfile(userId);

    const data: Prisma.TeacherProfileUpdateInput = {};
    let changed = false;

    if (body.teacherType !== undefined) {
      data.teacherType = this.validateTeacherType(body.teacherType);
      changed = true;
    }
    if (body.phone !== undefined) {
      data.phone = this.optionalText(body.phone, 'Nomor telepon', 30);
      changed = true;
    }
    if (body.bio !== undefined) {
      data.bio = this.optionalText(body.bio, 'Bio', MAX_TEXT_LENGTH);
      changed = true;
    }
    if (body.education !== undefined) {
      data.education = this.optionalText(
        body.education,
        'Pendidikan',
        MAX_SHORT_TEXT_LENGTH,
      );
      changed = true;
    }
    if (body.experience !== undefined) {
      data.experience = this.optionalText(
        body.experience,
        'Pengalaman',
        MAX_TEXT_LENGTH,
      );
      changed = true;
    }
    if (body.hourlyRate !== undefined) {
      if (body.hourlyRate === null) {
        throw new TeacherProfileError(
          'VALIDATION_ERROR',
          'Tarif per jam tidak boleh kosong',
        );
      }
      data.hourlyRate = this.numberInRange(
        body.hourlyRate,
        'Tarif per jam',
        1,
        MAX_HOURLY_RATE,
        true,
      );
      changed = true;
    }
    if (body.baseLatitude !== undefined) {
      data.baseLatitude = this.coordinate(
        body.baseLatitude,
        'Base latitude',
        -90,
        90,
      );
      changed = true;
    }
    if (body.baseLongitude !== undefined) {
      data.baseLongitude = this.coordinate(
        body.baseLongitude,
        'Base longitude',
        -180,
        180,
      );
      changed = true;
    }
    if (body.serviceRadiusKm !== undefined) {
      if (body.serviceRadiusKm === null) {
        throw new TeacherProfileError(
          'VALIDATION_ERROR',
          'Radius layanan tidak boleh kosong',
        );
      }
      data.serviceRadiusKm = this.numberInRange(
        body.serviceRadiusKm,
        'Radius layanan',
        MIN_SERVICE_RADIUS_KM,
        MAX_SERVICE_RADIUS_KM,
        true,
      );
      changed = true;
    }
    if (body.areaLabel !== undefined) {
      data.areaLabel = this.optionalText(
        body.areaLabel,
        'Label area',
        MAX_SHORT_TEXT_LENGTH,
      );
      changed = true;
    }

    if (!changed) {
      throw new TeacherProfileError(
        'VALIDATION_ERROR',
        'Tidak ada data yang diperbarui',
      );
    }

    const updated = await this.prisma.teacherProfile.update({
      where: { userId },
      data,
      include: PROFILE_INCLUDE,
    });

    this.logger.log(`Profil pengajar diperbarui: ${userId}`);

    return {
      data: {
        ...this.toOwnProfile(updated),
        warnings: this.buildWarnings(updated),
      },
    };
  }

  private async loadProfile(userId: string): Promise<ProfileWithRelations> {
    const profile = await this.prisma.teacherProfile.findUnique({
      where: { userId },
      include: PROFILE_INCLUDE,
    });

    if (!profile) {
      throw new TeacherProfileError(
        'NOT_FOUND',
        'Profil pengajar tidak ditemukan',
        404,
      );
    }

    return profile;
  }

  private hasKnownField(body: UpdateTeacherProfileRequest): boolean {
    return (
      body?.teacherType !== undefined ||
      body?.phone !== undefined ||
      body?.bio !== undefined ||
      body?.education !== undefined ||
      body?.experience !== undefined ||
      body?.hourlyRate !== undefined ||
      body?.baseLatitude !== undefined ||
      body?.baseLongitude !== undefined ||
      body?.serviceRadiusKm !== undefined ||
      body?.areaLabel !== undefined
    );
  }

  private validateTeacherType(
    value: unknown,
  ): 'LULUSAN' | 'PROFESIONAL' | null {
    if (value === null) {
      return null;
    }
    if (value === 'LULUSAN' || value === 'PROFESIONAL') {
      return value;
    }

    throw new TeacherProfileError(
      'VALIDATION_ERROR',
      'teacherType harus LULUSAN atau PROFESIONAL',
    );
  }

  private optionalText(
    value: unknown,
    label: string,
    maxLength: number,
  ): string | null {
    if (value === null) {
      return null;
    }
    if (typeof value !== 'string') {
      throw new TeacherProfileError(
        'VALIDATION_ERROR',
        `${label} harus berupa teks`,
      );
    }

    const text = value.trim();
    if (text === '') {
      return null;
    }
    if (text.length > maxLength) {
      throw new TeacherProfileError(
        'VALIDATION_ERROR',
        `${label} maksimal ${maxLength} karakter`,
      );
    }

    return text;
  }

  private coordinate(
    value: unknown,
    label: string,
    min: number,
    max: number,
  ): number | null {
    if (value === null) {
      return null;
    }

    return this.numberInRange(value, label, min, max, false);
  }

  private numberInRange(
    value: unknown,
    label: string,
    min: number,
    max: number,
    integer: boolean,
  ): number {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new TeacherProfileError(
        'VALIDATION_ERROR',
        `${label} harus berupa angka`,
      );
    }

    const number = integer ? Math.round(value) : value;

    if (number < min || number > max) {
      throw new TeacherProfileError(
        'VALIDATION_ERROR',
        `${label} harus antara ${min} dan ${max}`,
      );
    }

    return number;
  }

  private buildWarnings(profile: ProfileWithRelations): string[] {
    if (profile.hourlyRate === null) {
      return [];
    }

    const ranges = profile.subjects
      .map((teacherSubject) => RATE_RANGES[teacherSubject.jenjang])
      .filter(
        (range): range is { min: number; max: number } => range !== undefined,
      );

    if (ranges.length === 0) {
      return [];
    }

    const min = Math.min(...ranges.map((range) => range.min));
    const max = Math.max(...ranges.map((range) => range.max));

    if (profile.hourlyRate < min || profile.hourlyRate > max) {
      return [
        `Tarif di luar rentang rekomendasi Rp${min.toLocaleString('id-ID')} - Rp${max.toLocaleString('id-ID')}.`,
      ];
    }

    return [];
  }

  private toOwnProfile(profile: ProfileWithRelations): TeacherOwnProfile {
    const missingForSearch: SearchRequirement[] = [];

    if (profile.hourlyRate === null) {
      missingForSearch.push('HOURLY_RATE');
    }
    if (profile.baseLatitude === null || profile.baseLongitude === null) {
      missingForSearch.push('LOCATION');
    }
    if (profile.subjects.length === 0) {
      missingForSearch.push('SUBJECTS');
    }
    if (profile.verificationStatus !== 'TERVERIFIKASI') {
      missingForSearch.push('VERIFICATION');
    }

    return {
      id: profile.id,
      name: profile.user.name,
      teacherType: profile.teacherType,
      phone: profile.phone,
      bio: profile.bio,
      education: profile.education,
      experience: profile.experience,
      hourlyRate: profile.hourlyRate,
      baseLatitude: profile.baseLatitude,
      baseLongitude: profile.baseLongitude,
      serviceRadiusKm: profile.serviceRadiusKm,
      areaLabel: profile.areaLabel,
      verificationStatus: profile.verificationStatus,
      verifiedAt: profile.verifiedAt?.toISOString() ?? null,
      subjects: profile.subjects.map((teacherSubject) => ({
        subjectId: teacherSubject.subjectId,
        name: teacherSubject.subject.name,
        jenjang: teacherSubject.jenjang,
      })),
      availabilities: profile.availabilities.map((availability) => ({
        day: availability.day,
        startTime: availability.startTime,
        endTime: availability.endTime,
      })),
      isSearchable: missingForSearch.length === 0,
      missingForSearch,
      createdAt: profile.createdAt.toISOString(),
      updatedAt: profile.updatedAt.toISOString(),
    };
  }
}
