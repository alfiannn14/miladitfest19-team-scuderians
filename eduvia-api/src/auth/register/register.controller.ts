import {
  Controller,
  Post,
  Body,
  UploadedFiles,
  Req,
  UseInterceptors,
  BadRequestException,
  HttpCode,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { memoryStorage } from 'multer';
import type { Request } from 'express';
import { RegisterService } from './register.service.js';
import { RegisterError } from './register.exception.js';
import type { RegisterRequestDto } from './dto/register-request.dto.js';

interface ParsedFiles {
  ijazah: Array<{
    fieldname: string;
    originalname: string;
    mimetype: string;
    size: number;
    buffer: Buffer;
  }>;
  sertifikat: Array<{
    fieldname: string;
    originalname: string;
    mimetype: string;
    size: number;
    buffer: Buffer;
  }>;
}

@Controller('auth')
export class RegisterController {
  constructor(private readonly registerService: RegisterService) {}

  @Post('register')
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'ijazah', maxCount: 1 },
        { name: 'sertifikat', maxCount: 5 },
      ],
      { storage: memoryStorage() },
    ),
  )
  @HttpCode(201)
  async register(
    @Body() body: RegisterRequestDto,
    @UploadedFiles() files: any,
    @Req() req: Request,
  ) {
    const contentType = req.headers['content-type'] as string | undefined;

    const parsedFiles: ParsedFiles = {
      ijazah: (files?.ijazah ?? []).map((f: any) => ({
        fieldname: f.fieldname,
        originalname: f.originalname,
        mimetype: f.mimetype,
        size: f.size,
        buffer: f.buffer as Buffer,
      })),
      sertifikat: (files?.sertifikat ?? []).map((f: any) => ({
        fieldname: f.fieldname,
        originalname: f.originalname,
        mimetype: f.mimetype,
        size: f.size,
        buffer: f.buffer as Buffer,
      })),
    };

    try {
      return await this.registerService.register({
        body,
        files: parsedFiles,
        contentType,
      });
    } catch (error: unknown) {
      if (error instanceof RegisterError) {
        throw error;
      }
      const message =
        error instanceof Error ? error.message : 'Terjadi kesalahan saat pendaftaran';
      throw new BadRequestException({
        statusCode: 400,
        code: 'BAD_REQUEST',
        message,
      });
    }
  }
}
