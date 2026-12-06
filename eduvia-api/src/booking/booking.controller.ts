import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthGuard } from '../auth/auth.guard.js';
import type { AuthenticatedRequest } from '../auth/auth.guard.js';
import { PencariGuard } from '../teacher/match/pencari.guard.js';
import { TeacherGuard } from '../teacher/verification/teacher.guard.js';
import { BookingService } from './booking.service.js';
import type {
  BookingDetailResponse,
  BookingListResponse,
  BookingQuoteRequest,
  BookingQuoteResponse,
  CreateBookingRequest,
  ListBookingsQuery,
  RejectBookingRequest,
  SeekerBookingResponse,
  TeacherBookingResponse,
} from './dto/index.js';

@Controller('bookings')
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  @Post('quote')
  @UseGuards(AuthGuard, PencariGuard)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  async quote(
    @Req() req: AuthenticatedRequest,
    @Body() body: BookingQuoteRequest,
  ): Promise<BookingQuoteResponse> {
    return this.bookingService.quote(this.userId(req), body);
  }

  @Post()
  @UseGuards(AuthGuard, PencariGuard)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async create(
    @Req() req: AuthenticatedRequest,
    @Body() body: CreateBookingRequest,
  ): Promise<SeekerBookingResponse> {
    return this.bookingService.create(this.userId(req), body);
  }

  @Get()
  @UseGuards(AuthGuard, PencariGuard)
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  async list(
    @Req() req: AuthenticatedRequest,
    @Query() query: ListBookingsQuery,
  ): Promise<BookingListResponse> {
    return this.bookingService.listForSeeker(this.userId(req), query);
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

  @Post(':id/cancel')
  @UseGuards(AuthGuard, PencariGuard)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async cancel(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
  ): Promise<SeekerBookingResponse> {
    return this.bookingService.cancel(this.userId(req), id);
  }

  @Post(':id/accept')
  @UseGuards(AuthGuard, TeacherGuard)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async accept(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
  ): Promise<TeacherBookingResponse> {
    return this.bookingService.accept(this.userId(req), id);
  }

  @Post(':id/reject')
  @UseGuards(AuthGuard, TeacherGuard)
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async reject(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: RejectBookingRequest,
  ): Promise<TeacherBookingResponse> {
    return this.bookingService.reject(this.userId(req), id, body ?? {});
  }

  @Post(':id/complete')
  @UseGuards(AuthGuard, TeacherGuard)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async complete(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
  ): Promise<TeacherBookingResponse> {
    return this.bookingService.complete(this.userId(req), id);
  }

  private userId(req: AuthenticatedRequest): string {
    return req.user?.userId ?? '';
  }
}