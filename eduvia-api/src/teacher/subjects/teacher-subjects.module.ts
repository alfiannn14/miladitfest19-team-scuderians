import { Module } from '@nestjs/common';
import { TeacherSubjectsController } from './teacher-subjects.controller.js';
import { TeacherSubjectsService } from './teacher-subjects.service.js';
import { PrismaService } from '../../prisma.service.js';

@Module({
  controllers: [TeacherSubjectsController],
  providers: [TeacherSubjectsService, PrismaService],
})
export class TeacherSubjectsModule {}
