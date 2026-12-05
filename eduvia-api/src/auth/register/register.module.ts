import { Module } from '@nestjs/common';
import { RegisterController } from './register.controller.js';
import { RegisterService } from './register.service.js';
import { UploadthingService } from './uploadthing/uploadthing.service.js';
import { PrismaService } from '../../prisma.service.js';

@Module({
  controllers: [RegisterController],
  providers: [RegisterService, UploadthingService, PrismaService],
  exports: [RegisterService],
})
export class RegisterModule {}
