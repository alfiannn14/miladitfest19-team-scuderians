import { Module } from '@nestjs/common';
import { VerificationController } from './verification.controller.js';
import { VerificationService } from './verification.service.js';
import { PrismaService } from '../../prisma.service.js';
import { UploadthingService } from '../../auth/register/uploadthing/uploadthing.service.js';

@Module({
  controllers: [VerificationController],
  providers: [VerificationService, PrismaService, UploadthingService],
})
export class VerificationModule {}
