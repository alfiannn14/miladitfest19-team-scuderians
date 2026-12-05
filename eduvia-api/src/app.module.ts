import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaService } from './prisma.service.js';
import { RegisterModule } from './auth/register/register.module.js';
import { AuthModule } from './auth/auth.module.js';
import { VerificationModule } from './admin/verification/verification.module.js';
import { BookingModule } from './admin/bookings/booking.module.js';
import { UsersModule } from './admin/users/users.module.js';
import { TeacherVerificationModule } from './teacher/verification/verification.module.js';
import { GlobalExceptionFilter } from './exception-filter.exception.ts';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([
      {
        ttl: 120,
        limit: 3,
      },
    ]),
    RegisterModule,
    AuthModule,
    VerificationModule,
    BookingModule,
    UsersModule,
    TeacherVerificationModule,
    GlobalExceptionFilter,
  ],
  controllers: [AppController],
  providers: [AppService, PrismaService, GlobalExceptionFilter],
})
export class AppModule {}
