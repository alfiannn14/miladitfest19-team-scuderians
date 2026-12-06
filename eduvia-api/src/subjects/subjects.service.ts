import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service.js';
import type { SubjectListResponse } from './dto/subject-list-response.dto.js';

/**
 * Katalog mata pelajaran publik (referensi).
 * Hanya menampilkan mata pelajaran aktif, urut abjad, tanpa paginasi.
 */
@Injectable()
export class SubjectCatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async listSubjects(): Promise<SubjectListResponse> {
    const subjects = await this.prisma.subject.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });

    return { data: subjects };
  }
}
