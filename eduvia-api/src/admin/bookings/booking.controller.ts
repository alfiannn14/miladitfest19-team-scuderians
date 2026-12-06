import {
  Controller,
  Get,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthGuard } from '../../auth/auth.guard.js';
import { AdminGuard } from '../verification/admin.guard.js';
import { BookingService } from './booking.service.js';
import type { ListAdminBookingsQuery } from './dto/index.js';

@Controller('admin/bookings')
@UseGuards(AuthGuard, AdminGuard)
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  @Get()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  async listAllBookings(@Query() query: ListAdminBookingsQuery) {
    return this.bookingService.listBookings(query);
  }
}
