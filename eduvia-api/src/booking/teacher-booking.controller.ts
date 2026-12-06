import {
  Controller,
  Get,
  Param,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthGuard } from '../auth/auth.guard.js';
import type { AuthenticatedRequest } from '../auth/auth.guard.js';
import { TeacherGuard } from '../teacher/verification/teacher.guard.js';
import { BookingService } from './booking.service.js';
import type {
  BookingDetailResponse,
  BookingListResponse,
  ListBookingsQuery,
} from './dto/index.js';

@Controller('teacher/bookings')
export class TeacherBookingController {
  constructor(private readonly bookingService: BookingService) {}

  @Get()
  @UseGuards(AuthGuard, TeacherGuard)
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  async list(
    @Req() req: AuthenticatedRequest,
    @Query() query: ListBookingsQuery,
  ): Promise<BookingListResponse> {
    return this.bookingService.listForTeacher(this.userId(req), query);
  }

  @Get(':id')
  @UseGuards(AuthGuard)
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  async detail(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
  ): Promise<BookingDetailResponse> {
    return this.bookingService.getDetail(
      this.userId(req),
      req.user?.role ?? '',
      id,
    );
  }

  private userId(req: AuthenticatedRequest): string {
    return req.user?.userId ?? '';
  }
}