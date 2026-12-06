import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthGuard } from '../../auth/auth.guard.js';
import { AdminGuard } from '../verification/admin.guard.js';
import { SubjectsService } from './subjects.service.js';
import type {
  ListSubjectsQuery,
  SubjectListResponse,
  SubjectResponse,
  CreateSubjectRequest,
  UpdateSubjectRequest,
} from './dto/index.js';

@Controller('admin/subjects')
@UseGuards(AuthGuard, AdminGuard)
export class SubjectsController {
  constructor(private readonly subjectsService: SubjectsService) {}

  @Get()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  async listSubjects(
    @Query() query: ListSubjectsQuery,
  ): Promise<SubjectListResponse> {
    return this.subjectsService.listSubjects(query);
  }

  @Get(':id')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  async getSubject(@Param('id') id: string): Promise<SubjectResponse> {
    return this.subjectsService.getSubject(id);
  }

  @Post()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async createSubject(
    @Body() body: CreateSubjectRequest,
  ): Promise<SubjectResponse> {
    return this.subjectsService.createSubject(body);
  }

  @Patch(':id')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async updateSubject(
    @Param('id') id: string,
    @Body() body: UpdateSubjectRequest,
  ): Promise<SubjectResponse> {
    return this.subjectsService.updateSubject(id, body);
  }

  @Delete(':id')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async deleteSubject(@Param('id') id: string): Promise<SubjectResponse> {
    return this.subjectsService.deleteSubject(id);
  }
}
