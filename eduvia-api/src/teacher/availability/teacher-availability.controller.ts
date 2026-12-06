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
import { TeacherAvailabilityService } from './teacher-availability.service.js';
import type {
  AvailabilityListResponse,
  ReplaceAvailabilitiesRequest,
} from './dto/index.js';

@Controller('teachers/me/availabilities')
@UseGuards(AuthGuard, TeacherGuard)
export class TeacherAvailabilityController {
  constructor(
    private readonly availabilityService: TeacherAvailabilityService,
  ) {}

  @Get()
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  async getMyAvailabilities(
    @Req() req: AuthenticatedRequest,
  ): Promise<AvailabilityListResponse> {
    return this.availabilityService.getMyAvailabilities(this.userId(req));
  }

  @Put()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async replaceMyAvailabilities(
    @Req() req: AuthenticatedRequest,
    @Body() body: ReplaceAvailabilitiesRequest,
  ): Promise<AvailabilityListResponse> {
    return this.availabilityService.replaceMyAvailabilities(
      this.userId(req),
      body,
    );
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
