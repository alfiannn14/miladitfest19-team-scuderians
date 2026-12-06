import { Module } from '@nestjs/common';
import { TeacherMatchController } from './teacher-match.controller.js';
import { TeacherMatchService } from './teacher-match.service.js';
import { PrismaService } from '../../prisma.service.js';

@Module({
  controllers: [TeacherMatchController],
  providers: [TeacherMatchService, PrismaService],
})
export class TeacherMatchModule {}
