import {
  Injectable,
  Logger,
  NotFoundException,
  HttpStatus,
} from '@nestjs/common';
import { PrismaService } from '../../prisma.service.js';
import { UploadthingService } from '../../auth/register/uploadthing/uploadthing.service.js';
import { VerificationError } from '../../admin/verification/verification.exception.js';
import type { TeacherSubmissionResponse } from './dto/teacher-submission-response.dto.js';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const PDF_MAGIC = Buffer.from('%PDF', 'ascii');
const JPG_MAGIC = Buffer.from([0xff, 0xd8, 0xff]);

interface UploadedFile {
  fieldname: string;
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

interface ParsedFiles {
  ijazah: UploadedFile[];
  sertifikat: UploadedFile[];
}

@Injectable()
export class TeacherVerificationService {
  private readonly logger = new Logger(TeacherVerificationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly uploadthing: UploadthingService,
  ) {}

  async resubmit(userId: string, files: any): Promise<TeacherSubmissionResponse> {
    const teacherProfile = await this.prisma.teacherProfile.findUnique({
      where: { userId },
      include: {
        verificationSubmission: { include: { documents: true } },
        user: true,
      },
    });

    if (!teacherProfile) {
      throw new NotFoundException({
        statusCode: 404,
        code: 'NOT_FOUND',
        message: 'Profil pengajar tidak ditemukan',
      });
    }

    const existing = teacherProfile.verificationSubmission;

    // Hanya boleh mengunggah ulang jika belum ada submission, atau status saat ini PERLU_PERBAIKAN.
    // Submission yang masih MENUNGGU_PENINJAUAN atau sudah ditinjau (TERVERIFIKASI/DITOLAK) tidak dapat diunggah ulang.
    if (existing && existing.status !== 'PERLU_PERBAIKAN') {
      throw new VerificationError(
        'SUBMISSION_NOT_REVISABLE',
        'Pengajuan hanya dapat diunggah ulang saat status Perlu Perbaikan',
        HttpStatus.CONFLICT,
      );
    }

    const parsed: ParsedFiles = {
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

    if (parsed.ijazah.length === 0) {
      throw new VerificationError(
        'IJAZAH_REQUIRED',
        'Ijazah wajib diunggah',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
    if (parsed.ijazah.length > 1) {
      throw new VerificationError(
        'VALIDATION_ERROR',
        'Hanya diperbolehkan satu file ijazah',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
    if (parsed.sertifikat.length > 5) {
      throw new VerificationError(
        'VALIDATION_ERROR',
        'Maksimal 5 file sertifikat',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    const allFiles: { file: UploadedFile; type: 'IJAZAH' | 'SERTIFIKAT' }[] = [
      ...parsed.ijazah.map((f) => ({ file: f, type: 'IJAZAH' as const })),
      ...parsed.sertifikat.map((f) => ({ file: f, type: 'SERTIFIKAT' as const })),
    ];

    const uploadedKeys: string[] = [];
    const fileMetas: Array<{
      type: 'IJAZAH' | 'SERTIFIKAT';
      fileName: string;
      mimeType: string;
      sizeBytes: number;
      key: string;
    }> = [];

    try {
      for (const { file, type } of allFiles) {
        const detectedMimeType = await this.detectMimeType(file.buffer);
        const allowed =
          detectedMimeType === 'application/pdf' || detectedMimeType === 'image/jpeg';
        if (!allowed) {
          throw new VerificationError(
            'UNSUPPORTED_FILE_TYPE',
            `File ${file.originalname} harus berupa PDF atau JPG`,
            HttpStatus.UNPROCESSABLE_ENTITY,
          );
        }

        if (file.size > MAX_FILE_SIZE) {
          throw new VerificationError(
            'FILE_TOO_LARGE',
            `File ${file.originalname} melebihi batas 5 MB`,
            HttpStatus.UNPROCESSABLE_ENTITY,
          );
        }

        const uploaded = await this.uploadthing.uploadFile(
          file.buffer,
          file.originalname,
          file.mimetype,
        );
        uploadedKeys.push(uploaded.key);
        fileMetas.push({
          type,
          fileName: file.originalname,
          mimeType: detectedMimeType,
          sizeBytes: file.size,
          key: uploaded.key,
        });
      }

      return await this.prisma.$transaction(async (tx) => {
        // Hapus submission lama (cascade juga menghapus dokumennya) karena satu profil
        // hanya boleh memiliki satu submission (@unique pada teacherProfileId).
        if (existing) {
          await tx.verificationSubmission.delete({ where: { id: existing.id } });
        }

        const submission = await tx.verificationSubmission.create({
          data: {
            teacherProfileId: teacherProfile.id,
            status: 'MENUNGGU_PENINJAUAN',
          },
          include: { documents: true },
        });

        const documents = await tx.verificationDocument.createManyAndReturn({
          data: fileMetas.map((m) => ({
            submissionId: submission.id,
            type: m.type,
            fileName: m.fileName,
            mimeType: m.mimeType,
            sizeBytes: m.sizeBytes,
            fileKey: m.key,
          })),
          select: {
            id: true,
            type: true,
            fileName: true,
            mimeType: true,
            sizeBytes: true,
          },
        });

        await tx.teacherProfile.update({
          where: { id: teacherProfile.id },
          data: { verificationStatus: 'MENUNGGU_PENINJAUAN', verifiedAt: null },
        });

        return {
          id: submission.id,
          status: submission.status,
          submittedAt: submission.submittedAt.toISOString(),
          reviewedAt: null,
          adminNote: null,
          documents: documents.map((d) => ({
            id: d.id,
            type: d.type as 'IJAZAH' | 'SERTIFIKAT',
            fileName: d.fileName,
            mimeType: d.mimeType,
            sizeBytes: d.sizeBytes,
          })),
        };
      });
    } catch (error) {
      // Rollback file yang sudah terunggah ke UploadThing jika transaksi gagal
      if (uploadedKeys.length > 0) {
        try {
          await this.uploadthing.deleteFiles(uploadedKeys);
        } catch (cleanupError) {
          this.logger.error('Gagal membersihkan file UploadThing setelah rollback', cleanupError);
        }
      }
      throw error;
    }
  }

  private async detectMimeType(buffer: Buffer): Promise<string> {
    const pdfHeader = buffer.subarray(0, PDF_MAGIC.length);
    const jpgHeader = buffer.subarray(0, JPG_MAGIC.length);

    if (pdfHeader.equals(PDF_MAGIC)) {
      return 'application/pdf';
    }
    if (jpgHeader.equals(JPG_MAGIC)) {
      return 'image/jpeg';
    }

    try {
      const { fileTypeFromBuffer } = await import('file-type');
      const ft = await fileTypeFromBuffer(buffer);
      if (ft) return ft.mime;
    } catch {
      // abaikan error fallback
    }

    return 'application/octet-stream';
  }
}
