import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaService } from './prisma.service.js';
import { RegisterModule } from './auth/register/register.module.js';
import { AuthModule } from './auth/auth.module.js';
import { VerificationModule } from './admin/verification/verification.module.js';
import { BookingModule } from './admin/bookings/booking.module.js';
import { BookingCoreModule } from './booking/booking.module.js';
import { UsersModule } from './admin/users/users.module.js';
import { SubjectsModule } from './admin/subjects/subjects.module.js';
import { TeacherVerificationModule } from './teacher/verification/verification.module.js';
import { TeacherProfileModule } from './teacher/profile/profile.module.js';
import { TeacherSubjectsModule } from './teacher/subjects/teacher-subjects.module.js';
import { TeacherAvailabilityModule } from './teacher/availability/teacher-availability.module.js';
import { TeacherMatchModule } from './teacher/match/teacher-match.module.js';
import { TeacherDetailModule } from './teacher/detail/teacher-detail.module.js';
import { SubjectCatalogModule } from './subjects/subjects.module.js';
import { GlobalExceptionFilter } from './exception-filter.exception.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([
      {
        // ttl dalam milidetik: 120 request per menit per endpoint per IP.
        ttl: 60_000,
        limit: 120,
      },
    ]),
    RegisterModule,
    AuthModule,
    VerificationModule,
    BookingModule,
    BookingCoreModule,
    UsersModule,
    SubjectsModule,
    TeacherVerificationModule,
    TeacherProfileModule,
    TeacherSubjectsModule,
    TeacherAvailabilityModule,
    TeacherMatchModule,
    TeacherDetailModule,
    SubjectCatalogModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    PrismaService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
  ],
})
export class AppModule {}
