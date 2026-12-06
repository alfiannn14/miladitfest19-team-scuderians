import {
  Controller,
  Get,
  Put,
  Patch,
  Body,
  Req,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { AuthenticatedRequest } from '../../auth/auth.guard.js';
import { AuthGuard } from '../../auth/auth.guard.js';
import { TeacherGuard } from '../verification/teacher.guard.js';
import { TeacherProfileService } from './profile.service.js';
import type {
  UpdateTeacherProfileRequest,
  TeacherProfileResponse,
  TeacherProfileSavedResponse,
} from './dto/index.js';

@Controller('teachers/me/profile')
@UseGuards(AuthGuard, TeacherGuard)
export class TeacherProfileController {
  constructor(private readonly profileService: TeacherProfileService) {}

  @Get()
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  async getMyProfile(
    @Req() req: AuthenticatedRequest,
  ): Promise<TeacherProfileResponse> {
    return this.profileService.getMyProfile(this.userId(req));
  }

  @Put()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async replaceMyProfile(
    @Req() req: AuthenticatedRequest,
    @Body() body: UpdateTeacherProfileRequest,
  ): Promise<TeacherProfileSavedResponse> {
    return this.profileService.replaceMyProfile(this.userId(req), body);
  }

  @Patch()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async updateMyProfile(
    @Req() req: AuthenticatedRequest,
    @Body() body: UpdateTeacherProfileRequest,
  ): Promise<TeacherProfileSavedResponse> {
    return this.profileService.updateMyProfile(this.userId(req), body);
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

@Controller('teachers/me/service-area')
@UseGuards(AuthGuard, TeacherGuard)
export class ServiceAreaController {
  constructor(private readonly profileService: TeacherProfileService) {}

  @Put()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async updateServiceArea(
    @Req() req: AuthenticatedRequest,
    @Body() body: UpdateTeacherProfileRequest,
  ): Promise<TeacherProfileSavedResponse> {
    return this.profileService.updateMyProfile(this.userId(req), body);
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
