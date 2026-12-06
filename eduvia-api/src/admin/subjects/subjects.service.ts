import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma.service.js';
import { SubjectError } from './subjects.exception.js';
import type { Prisma, Subject } from '../../generated/prisma/client.js';
import type {
  ListSubjectsQuery,
  SubjectItem,
  SubjectListResponse,
  SubjectResponse,
  CreateSubjectRequest,
  UpdateSubjectRequest,
} from './dto/index.js';

const DEFAULT_LIMIT = 10;
const DEFAULT_PAGE = 1;
const MAX_LIMIT = 100;
const MAX_NAME_LENGTH = 80;
const MAX_CODE_LENGTH = 20;

@Injectable()
export class SubjectsService {
  private readonly logger = new Logger(SubjectsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async listSubjects(query: ListSubjectsQuery): Promise<SubjectListResponse> {
    const page = Math.max(1, parseInt(query.page ?? '', 10) || DEFAULT_PAGE);
    const limit = Math.max(
      1,
      Math.min(parseInt(query.limit ?? '', 10) || DEFAULT_LIMIT, MAX_LIMIT),
    );
    const skip = (page - 1) * limit;

    const where: Prisma.SubjectWhereInput = {};

    if (query.isActive !== undefined && query.isActive !== '') {
      if (query.isActive !== 'true' && query.isActive !== 'false') {
        throw new SubjectError(
          'VALIDATION_ERROR',
          'Filter isActive harus bernilai true atau false',
        );
      }
      where.isActive = query.isActive === 'true';
    }

    const search = query.search?.trim();
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { code: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [subjects, total] = await this.prisma.$transaction([
      this.prisma.subject.findMany({
        where,
        orderBy: { name: 'asc' },
        skip,
        take: limit,
      }),
      this.prisma.subject.count({ where }),
    ]);

    return {
      data: subjects.map((subject) => this.toItem(subject)),
      meta: {
        page,
        limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / limit),
      },
    };
  }

  async getSubject(id: string): Promise<SubjectResponse> {
    const subject = await this.prisma.subject.findUnique({ where: { id } });

    if (!subject) {
      throw new SubjectError(
        'NOT_FOUND',
        'Mata pelajaran tidak ditemukan',
        404,
      );
    }

    return { data: this.toItem(subject) };
  }

  async createSubject(body: CreateSubjectRequest): Promise<SubjectResponse> {
    const name = this.validateName(body?.name);
    const code = this.validateCode(body?.code);
    const isActive = this.validateIsActive(body?.isActive);

    await this.ensureUnique(name, code);

    try {
      const subject = await this.prisma.subject.create({
        data: { name, code, isActive },
      });
      this.logger.log(`Mata pelajaran dibuat: ${subject.name} (${subject.id})`);
      return { data: this.toItem(subject) };
    } catch (error: unknown) {
      this.handleUniqueConstraint(error, name, code);
      throw error;
    }
  }

  async updateSubject(
    id: string,
    body: UpdateSubjectRequest,
  ): Promise<SubjectResponse> {
    const existing = await this.prisma.subject.findUnique({ where: { id } });

    if (!existing) {
      throw new SubjectError(
        'NOT_FOUND',
        'Mata pelajaran tidak ditemukan',
        404,
      );
    }

    if (
      body?.name === undefined &&
      body?.code === undefined &&
      body?.isActive === undefined
    ) {
      throw new SubjectError(
        'VALIDATION_ERROR',
        'Tidak ada data yang diperbarui',
      );
    }

    const name =
      body.name === undefined ? existing.name : this.validateName(body.name);
    const code =
      body.code === undefined ? existing.code : this.validateCode(body.code);
    const isActive =
      body.isActive === undefined
        ? existing.isActive
        : this.validateIsActive(body.isActive);

    if (name !== existing.name || code !== existing.code) {
      await this.ensureUnique(name, code, id);
    }

    try {
      const subject = await this.prisma.subject.update({
        where: { id },
        data: { name, code, isActive },
      });
      this.logger.log(`Mata pelajaran diperbarui: ${subject.name} (${subject.id})`);
      return { data: this.toItem(subject) };
    } catch (error: unknown) {
      this.handleUniqueConstraint(error, name, code);
      throw error;
    }
  }

  /**
   * Menghapus mata pelajaran dengan soft-delete (`isActive = false`).
   * Data tidak dihapus permanen agar relasi `TeacherSubject` yang sudah ada
   * tetap valid dan dapat diaktifkan kembali lewat PATCH.
   */
  async deleteSubject(id: string): Promise<SubjectResponse> {
    const existing = await this.prisma.subject.findUnique({ where: { id } });

    if (!existing) {
      throw new SubjectError(
        'NOT_FOUND',
        'Mata pelajaran tidak ditemukan',
        404,
      );
    }

    const subject = await this.prisma.subject.update({
      where: { id },
      data: { isActive: false },
    });
    this.logger.log(`Mata pelajaran dinonaktifkan: ${subject.name} (${subject.id})`);
    return { data: this.toItem(subject) };
  }

  private async ensureUnique(
    name: string,
    code: string | null,
    excludeId?: string,
  ): Promise<void> {
    const nameFilter: Prisma.SubjectWhereInput = {
      name: { equals: name, mode: 'insensitive' },
      ...(excludeId ? { NOT: { id: excludeId } } : {}),
    };
    const duplicateName = await this.prisma.subject.findFirst({
      where: nameFilter,
    });

    if (duplicateName) {
      throw new SubjectError(
        'SUBJECT_ALREADY_EXISTS',
        `Mata pelajaran "${name}" sudah ada`,
      );
    }

    if (!code) {
      return;
    }

    const codeFilter: Prisma.SubjectWhereInput = {
      code: { equals: code, mode: 'insensitive' },
      ...(excludeId ? { NOT: { id: excludeId } } : {}),
    };
    const duplicateCode = await this.prisma.subject.findFirst({
      where: codeFilter,
    });

    if (duplicateCode) {
      throw new SubjectError(
        'SUBJECT_CODE_ALREADY_EXISTS',
        `Kode mata pelajaran "${code}" sudah dipakai`,
      );
    }
  }

  private handleUniqueConstraint(
    error: unknown,
    name: string,
    code: string | null,
  ): void {
    if (
      error !== null &&
      typeof error === 'object' &&
      (error as { code?: string }).code === 'P2002'
    ) {
      const target = (error as { meta?: { target?: string[] } }).meta?.target;
      if (Array.isArray(target) && target.includes('code')) {
        throw new SubjectError(
          'SUBJECT_CODE_ALREADY_EXISTS',
          `Kode mata pelajaran "${code}" sudah dipakai`,
        );
      }
      throw new SubjectError(
        'SUBJECT_ALREADY_EXISTS',
        `Mata pelajaran "${name}" sudah ada`,
      );
    }
  }

  private validateName(value: unknown): string {
    if (typeof value !== 'string') {
      throw new SubjectError(
        'VALIDATION_ERROR',
        'Nama mata pelajaran wajib diisi',
      );
    }

    const name = value.trim();
    if (name.length < 2) {
      throw new SubjectError(
        'VALIDATION_ERROR',
        'Nama mata pelajaran minimal 2 karakter',
      );
    }
    if (name.length > MAX_NAME_LENGTH) {
      throw new SubjectError(
        'VALIDATION_ERROR',
        `Nama mata pelajaran maksimal ${MAX_NAME_LENGTH} karakter`,
      );
    }

    return name;
  }

  private validateCode(value: unknown): string | null {
    if (value === undefined || value === null) {
      return null;
    }
    if (typeof value !== 'string') {
      throw new SubjectError(
        'VALIDATION_ERROR',
        'Kode mata pelajaran harus berupa teks',
      );
    }

    const code = value.trim().toUpperCase();
    if (code === '') {
      return null;
    }
    if (code.length > MAX_CODE_LENGTH) {
      throw new SubjectError(
        'VALIDATION_ERROR',
        `Kode mata pelajaran maksimal ${MAX_CODE_LENGTH} karakter`,
      );
    }

    return code;
  }

  private validateIsActive(value: unknown): boolean {
    if (value === undefined || value === null) {
      return true;
    }
    if (typeof value !== 'boolean') {
      throw new SubjectError(
        'VALIDATION_ERROR',
        'isActive harus berupa boolean',
      );
    }

    return value;
  }

  private toItem(subject: Subject): SubjectItem {
    return {
      id: subject.id,
      name: subject.name,
      code: subject.code,
      isActive: subject.isActive,
      createdAt: subject.createdAt.toISOString(),
      updatedAt: subject.updatedAt.toISOString(),
    };
  }
}
