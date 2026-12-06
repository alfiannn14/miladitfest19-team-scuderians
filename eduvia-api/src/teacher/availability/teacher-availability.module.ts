import { Module } from '@nestjs/common';
import { TeacherAvailabilityController } from './teacher-availability.controller.js';
import { TeacherAvailabilityService } from './teacher-availability.service.js';
import { PrismaService } from '../../prisma.service.js';

@Module({
  controllers: [TeacherAvailabilityController],
  providers: [TeacherAvailabilityService, PrismaService],
})
export class TeacherAvailabilityModule {}
