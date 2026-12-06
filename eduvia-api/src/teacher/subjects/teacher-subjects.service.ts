import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma.service.js';
import { TeacherSubjectError } from './teacher-subjects.exception.js';
import type { Prisma } from '../../generated/prisma/client.js';
import type {
  ReplaceTeacherSubjectsRequest,
  TeacherJenjang,
  TeacherSubjectItem,
  TeacherSubjectListResponse,
} from './dto/index.js';

type TeacherSubjectWithName = Prisma.TeacherSubjectGetPayload<{
  include: { subject: true };
}>;

const JENJANG_VALUES: readonly TeacherJenjang[] = ['SD', 'SMP', 'SMA_SMK'];

const SUBJECT_INCLUDE = { subject: true } as const;

@Injectable()
export class TeacherSubjectsService {
  private readonly logger = new Logger(TeacherSubjectsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getMySubjects(userId: string): Promise<TeacherSubjectListResponse> {
    const profile = await this.requireProfile(userId);
    return this.listForProfile(profile.id);
  }

  async replaceMySubjects(
    userId: string,
    body: ReplaceTeacherSubjectsRequest,
  ): Promise<TeacherSubjectListResponse> {
    const profile = await this.requireProfile(userId);
    const items = this.parseItems(body);

    const subjectIds = [...new Set(items.map((item) => item.subjectId))];
    const [subjects, existing] = await Promise.all([
      this.prisma.subject.findMany({
        where: { id: { in: subjectIds } },
        select: { id: true, name: true, isActive: true },
      }),
      this.prisma.teacherSubject.findMany({
        where: { teacherProfileId: profile.id },
        select: { subjectId: true, jenjang: true },
      }),
    ]);

    const subjectsById = new Map(subjects.map((subject) => [subject.id, subject]));

    for (const subjectId of subjectIds) {
      if (!subjectsById.has(subjectId)) {
        throw new TeacherSubjectError(
          'VALIDATION_ERROR',
          `Mata pelajaran dengan id "${subjectId}" tidak ditemukan`,
        );
      }
    }

    const existingKeys = new Set(
      existing.map((item) => this.compositeKey(item.subjectId, item.jenjang)),
    );

    for (const item of items) {
      const subject = subjectsById.get(item.subjectId);
      if (!subject) {
        continue;
      }
      if (
        !subject.isActive &&
        !existingKeys.has(this.compositeKey(item.subjectId, item.jenjang))
      ) {
        throw new TeacherSubjectError(
          'VALIDATION_ERROR',
          `Mata pelajaran "${subject.name}" sudah dinonaktifkan`,
        );
      }
    }

    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.teacherSubject.deleteMany({
          where: { teacherProfileId: profile.id },
        });
        await tx.teacherSubject.createMany({
          data: items.map((item) => ({
            teacherProfileId: profile.id,
            subjectId: item.subjectId,
            jenjang: item.jenjang,
          })),
        });
      });
    } catch (error: unknown) {
      if (
        error !== null &&
        typeof error === 'object' &&
        (error as { code?: string }).code === 'P2002'
      ) {
        throw new TeacherSubjectError(
          'VALIDATION_ERROR',
          'Kombinasi mata pelajaran dan jenjang tidak boleh duplikat',
        );
      }
      throw error;
    }

    this.logger.log(
      `Bidang ajar pengajar diperbarui: ${userId} (${items.length} item)`,
    );

    return this.listForProfile(profile.id);
  }

  private async listForProfile(
    teacherProfileId: string,
  ): Promise<TeacherSubjectListResponse> {
    const subjects = await this.prisma.teacherSubject.findMany({
      where: { teacherProfileId },
      include: SUBJECT_INCLUDE,
      orderBy: [{ subject: { name: 'asc' } }, { jenjang: 'asc' }],
    });

    return { data: subjects.map((subject) => this.toItem(subject)) };
  }

  private async requireProfile(
    userId: string,
  ): Promise<{ id: string }> {
    const profile = await this.prisma.teacherProfile.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!profile) {
      throw new TeacherSubjectError(
        'NOT_FOUND',
        'Profil pengajar tidak ditemukan',
        404,
      );
    }

    return profile;
  }

  private parseItems(
    body: ReplaceTeacherSubjectsRequest,
  ): Array<{ subjectId: string; jenjang: TeacherJenjang }> {
    const items = body?.items;

    if (!Array.isArray(items) || items.length === 0) {
      throw new TeacherSubjectError(
        'VALIDATION_ERROR',
        'items wajib berisi minimal satu bidang ajar',
      );
    }

    const seen = new Set<string>();

    return items.map((raw, index) => {
      if (raw === null || typeof raw !== 'object') {
        throw new TeacherSubjectError(
          'VALIDATION_ERROR',
          `items[${index}] harus berupa objek`,
        );
      }

      const subjectId = raw.subjectId;
      if (typeof subjectId !== 'string' || subjectId.trim() === '') {
        throw new TeacherSubjectError(
          'VALIDATION_ERROR',
          `items[${index}].subjectId wajib diisi`,
        );
      }

      const jenjang = raw.jenjang;
      if (!JENJANG_VALUES.includes(jenjang)) {
        throw new TeacherSubjectError(
          'VALIDATION_ERROR',
          `items[${index}].jenjang harus salah satu dari ${JENJANG_VALUES.join(', ')}`,
        );
      }

      const normalizedSubjectId = subjectId.trim();
      const key = this.compositeKey(normalizedSubjectId, jenjang);
      if (seen.has(key)) {
        throw new TeacherSubjectError(
          'VALIDATION_ERROR',
          'Kombinasi mata pelajaran dan jenjang tidak boleh duplikat',
        );
      }
      seen.add(key);

      return { subjectId: normalizedSubjectId, jenjang };
    });
  }

  private compositeKey(subjectId: string, jenjang: TeacherJenjang): string {
    return `${subjectId}:${jenjang}`;
  }

  private toItem(subject: TeacherSubjectWithName): TeacherSubjectItem {
    return {
      subjectId: subject.subjectId,
      name: subject.subject.name,
      jenjang: subject.jenjang,
    };
  }
}
