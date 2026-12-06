import {
  Controller,
  Post,
  UseInterceptors,
  UploadedFiles,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { Throttle } from '@nestjs/throttler';
import type { AuthenticatedRequest } from '../../auth/auth.guard.js';
import { Req as ReqDecorator } from '@nestjs/common';
import { AuthGuard } from '../../auth/auth.guard.js';
import { TeacherGuard } from './teacher.guard.js';
import { TeacherVerificationService } from './verification.service.js';
import type { TeacherSubmissionResponse } from './dto/teacher-submission-response.dto.js';

@Controller('teacher/verification-submissions')
@UseGuards(AuthGuard, TeacherGuard)
export class TeacherVerificationController {
  constructor(private readonly service: TeacherVerificationService) {}

  @Post()
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @UseInterceptors(
    FileFieldsInterceptor(
      [{ name: 'ijazah', maxCount: 1 }, { name: 'sertifikat', maxCount: 5 }],
      { storage: memoryStorage() },
    ),
  )
  async resubmitVerification(
    @UploadedFiles() files: any,
    @ReqDecorator() req: AuthenticatedRequest,
  ): Promise<TeacherSubmissionResponse> {
    const userId = req.user?.userId;
    if (!userId) {
      throw new BadRequestException({
        statusCode: 400,
        code: 'BAD_REQUEST',
        message: 'userId tidak tersedia',
      });
    }
    return this.service.resubmit(userId, files);
  }
}
