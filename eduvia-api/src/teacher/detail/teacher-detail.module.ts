import { Module } from '@nestjs/common';
import { TeacherDetailController } from './teacher-detail.controller.js';
import { TeacherAvailabilityDetailController } from './teacher-detail.controller.js';
import { TeacherDetailService } from './teacher-detail.service.js';
import { PrismaService } from '../../prisma.service.js';

@Module({
  controllers: [TeacherDetailController, TeacherAvailabilityDetailController],
  providers: [TeacherDetailService, PrismaService],
})
export class TeacherDetailModule {}