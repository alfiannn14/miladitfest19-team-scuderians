import { Controller, Get } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { SubjectCatalogService } from './subjects.service.js';
import type { SubjectListResponse } from './dto/subject-list-response.dto.js';

/**
 * Referensi publik. Tidak memerlukan autentikasi.
 */
@Controller('subjects')
export class SubjectsController {
  constructor(private readonly subjectsService: SubjectCatalogService) {}

  @Get()
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  async listSubjects(): Promise<SubjectListResponse> {
    return this.subjectsService.listSubjects();
  }
}
