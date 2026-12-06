import { Module } from '@nestjs/common';
import { TeacherProfileController } from './profile.controller.js';
import { ServiceAreaController } from './profile.controller.js';
import { TeacherProfileService } from './profile.service.js';
import { PrismaService } from '../../prisma.service.js';

@Module({
  controllers: [TeacherProfileController, ServiceAreaController],
  providers: [TeacherProfileService, PrismaService],
})
export class TeacherProfileModule {}
