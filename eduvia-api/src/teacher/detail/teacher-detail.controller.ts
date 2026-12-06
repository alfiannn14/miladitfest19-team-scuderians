import {
  Controller,
  Get,
  Param,
  Query,
  Req,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { AuthenticatedRequest } from '../../auth/auth.guard.js';
import { AuthGuard } from '../../auth/auth.guard.js';
import { PencariGuard } from '../match/pencari.guard.js';
import { PencariAdminGuard } from './pencari-admin.guard.js';
import { TeacherDetailService } from './teacher-detail.service.js';
import { TeacherDetailError } from './teacher-detail.exception.js';
import type {
  DateAvailabilityResponse,
  TeacherDetailResponse,
} from './dto/index.js';

@Controller('teachers')
@UseGuards(AuthGuard, PencariAdminGuard)
export class TeacherDetailController {
  constructor(private readonly detailService: TeacherDetailService) {}

  @Get(':teacherId')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  async getTeacher(
    @Req() req: AuthenticatedRequest,
    @Param('teacherId') teacherId: string,
    @Query('latitude') latitude?: string,
    @Query('longitude') longitude?: string,
  ): Promise<TeacherDetailResponse> {
    return this.detailService.getTeacher(
      teacherId,
      this.role(req),
      this.coordinates(latitude, longitude),
    );
  }

  private role(req: AuthenticatedRequest): string {
    const role = req.user?.role;
    if (!role) {
      throw new BadRequestException({
        statusCode: 400,
        code: 'BAD_REQUEST',
        message: 'role tidak tersedia',
      });
    }
    return role;
  }

  private coordinates(
    latitude?: string,
    longitude?: string,
  ): { latitude: number; longitude: number } | undefined {
    const hasLatitude = latitude !== undefined && latitude !== '';
    const hasLongitude = longitude !== undefined && longitude !== '';

    if (!hasLatitude && !hasLongitude) {
      return undefined;
    }

    if (!hasLatitude || !hasLongitude) {
      throw new TeacherDetailError(
        'VALIDATION_ERROR',
        'latitude dan longitude harus dikirim bersamaan',
        422,
      );
    }

    const lat = Number(latitude);
    const lng = Number(longitude);

    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      throw new TeacherDetailError(
        'VALIDATION_ERROR',
        'latitude harus antara -90 dan 90',
        422,
      );
    }

    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      throw new TeacherDetailError(
        'VALIDATION_ERROR',
        'longitude harus antara -180 dan 180',
        422,
      );
    }

    return { latitude: lat, longitude: lng };
  }
}

@Controller('teachers')
@UseGuards(AuthGuard, PencariGuard)
export class TeacherAvailabilityDetailController {
  constructor(private readonly detailService: TeacherDetailService) {}

  @Get(':teacherId/availability')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  async getAvailability(
    @Param('teacherId') teacherId: string,
    @Query('date') date?: string,
  ): Promise<DateAvailabilityResponse> {
    if (!date || date.trim() === '') {
      throw new TeacherDetailError(
        'VALIDATION_ERROR',
        'date wajib diisi',
        422,
      );
    }

    return this.detailService.getAvailability(teacherId, date.trim());
  }
}