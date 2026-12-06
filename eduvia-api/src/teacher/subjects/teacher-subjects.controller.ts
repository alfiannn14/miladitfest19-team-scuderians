import {
  Controller,
  Get,
  Put,
  Body,
  Req,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { AuthenticatedRequest } from '../../auth/auth.guard.js';
import { AuthGuard } from '../../auth/auth.guard.js';
import { TeacherGuard } from '../verification/teacher.guard.js';
import { TeacherSubjectsService } from './teacher-subjects.service.js';
import type {
  ReplaceTeacherSubjectsRequest,
  TeacherSubjectListResponse,
} from './dto/index.js';

@Controller('teachers/me/subjects')
@UseGuards(AuthGuard, TeacherGuard)
export class TeacherSubjectsController {
  constructor(private readonly subjectsService: TeacherSubjectsService) {}

  @Get()
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  async getMySubjects(
    @Req() req: AuthenticatedRequest,
  ): Promise<TeacherSubjectListResponse> {
    return this.subjectsService.getMySubjects(this.userId(req));
  }

  @Put()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async replaceMySubjects(
    @Req() req: AuthenticatedRequest,
    @Body() body: ReplaceTeacherSubjectsRequest,
  ): Promise<TeacherSubjectListResponse> {
    return this.subjectsService.replaceMySubjects(this.userId(req), body);
  }

  private userId(req: AuthenticatedRequest): string {
    const userId = req.user?.userId;
    if (!userId) {
      throw new BadRequestException({
        statusCode: 400,
        code: 'BAD_REQUEST',
        message: 'userId tidak tersedia',
      });
    }
    return userId;
  }
}
