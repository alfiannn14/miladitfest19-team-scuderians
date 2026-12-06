import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Query,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { AuthenticatedRequest } from '../../auth/auth.guard.js';
import { Req } from '@nestjs/common';
import { AuthGuard } from '../../auth/auth.guard.js';
import { AdminGuard } from './admin.guard.js';
import { VerificationService } from './verification.service.js';
import type {
  ListVerificationQueueQuery,
  AdminSubmissionListResponse,
  AdminSubmissionDetailResponse,
} from './dto/index.js';
import type { ApproveSubmissionRequest } from './dto/index.js';
import type { RejectSubmissionRequest } from './dto/index.js';

interface SignedUrlResponse {
  url: string;
  expiresIn: number;
}

@Controller('admin/verification-submissions')
@UseGuards(AuthGuard, AdminGuard)
export class VerificationController {
  constructor(private readonly verificationService: VerificationService) {}

  @Get()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  async listVerificationQueue(
    @Query() query: ListVerificationQueueQuery,
  ): Promise<AdminSubmissionListResponse> {
    return this.verificationService.listSubmissions(query);
  }

  @Get(':id')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  async getVerificationSubmissionForReview(
    @Param('id') id: string,
  ): Promise<AdminSubmissionDetailResponse> {
    return this.verificationService.getSubmissionForReview(id);
  }

  @Get(':submissionId/documents/:documentId/url')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  async getDocumentSignedUrl(
    @Param('submissionId') submissionId: string,
    @Param('documentId') documentId: string,
  ): Promise<SignedUrlResponse> {
    return this.verificationService.getDocumentSignedUrl(submissionId, documentId);
  }

  @Post(':id/approve')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async approveVerificationSubmission(
    @Param('id') id: string,
    @Body() body: ApproveSubmissionRequest,
    @Req() req: AuthenticatedRequest,
  ): Promise<AdminSubmissionDetailResponse> {
    const reviewerId = req.user?.userId;
    if (!reviewerId) {
      throw new BadRequestException({
        statusCode: 400,
        code: 'BAD_REQUEST',
        message: 'userId tidak tersedia',
      });
    }
    return this.verificationService.approveSubmission(id, body, reviewerId);
  }

  @Post(':id/reject')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async rejectVerificationSubmission(
    @Param('id') id: string,
    @Body() body: RejectSubmissionRequest,
    @Req() req: AuthenticatedRequest,
  ): Promise<AdminSubmissionDetailResponse> {
    const reviewerId = req.user?.userId;
    if (!reviewerId) {
      throw new BadRequestException({
        statusCode: 400,
        code: 'BAD_REQUEST',
        message: 'userId tidak tersedia',
      });
    }
    return this.verificationService.rejectSubmission(id, body, reviewerId);
  }
}
