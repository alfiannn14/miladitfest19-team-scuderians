import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthGuard } from '../../auth/auth.guard.js';
import { PencariGuard } from './pencari.guard.js';
import { TeacherMatchService } from './teacher-match.service.js';
import type {
  TeacherMatchRequest,
  TeacherMatchResponse,
} from './dto/index.js';

@Controller('teachers/match')
@UseGuards(AuthGuard, PencariGuard)
export class TeacherMatchController {
  constructor(private readonly matchService: TeacherMatchService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  async matchTeacher(
    @Body() body: TeacherMatchRequest,
  ): Promise<TeacherMatchResponse> {
    return this.matchService.matchTeacher(body);
  }
}
