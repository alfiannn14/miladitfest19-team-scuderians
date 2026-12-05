import { Module } from '@nestjs/common';
import { TeacherVerificationController } from './verification.controller.js';
import { TeacherVerificationService } from './verification.service.js';
import { PrismaService } from '../../prisma.service.js';
import { UploadthingService } from '../../auth/register/uploadthing/uploadthing.service.js';

@Module({
  controllers: [TeacherVerificationController],
  providers: [TeacherVerificationService, PrismaService, UploadthingService],
})
export class TeacherVerificationModule {}
