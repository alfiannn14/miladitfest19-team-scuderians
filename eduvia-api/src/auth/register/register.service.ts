import { createRequire } from 'node:module';
import {
  Injectable,
  Logger,
  HttpStatus,
} from '@nestjs/common';
import { PrismaService } from '../../prisma.service.js';
import { UploadthingService } from './uploadthing/uploadthing.service.js';
import { RegisterError } from './register.exception.js';
import {
  AuthSessionResponse,
  AuthSessionData,
  VerificationSubmissionDto,
} from './dto/auth-session-response.dto.js';

const require = createRequire(import.meta.url);
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const crypto = require('crypto');

const { sign } = jwt;
const { hash } = bcrypt;

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5.242.880 byte

// Magic bytes berdasarkan isi file (bukan ekstensi)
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

interface RegisterInput {
  body: Record<string, any>;
  files: ParsedFiles;
  contentType: string | undefined;
}

@Injectable()
export class RegisterService {
  private readonly logger = new Logger(RegisterService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly uploadthing: UploadthingService,
  ) {}

  async register(input: RegisterInput): Promise<AuthSessionResponse> {
    const { body, files, contentType } = input;
    const role: string | undefined = body.role;
    const isJson = contentType?.startsWith('application/json');
    const isMultipart = contentType?.startsWith('multipart/form-data');

    // 1. Validasi role — harus muncul sebelum VALIDATION_ERROR generik
    if (role !== 'PENCARI' && role !== 'PENGAJAR') {
      throw new RegisterError(
        'ROLE_NOT_ALLOWED',
        'Role hanya boleh PENCARI atau PENGAJAR',
      );
    }

    // 2. PENGAJAR yang mengirim JSON = tanpa ijazah -> IJAZAH_REQUIRED
    if (role === 'PENGAJAR' && isJson) {
      throw new RegisterError(
        'IJAZAH_REQUIRED',
        'Pengajar wajib mengunggah ijazah (multipart/form-data)',
      );
    }

    // 3. Cek email sudah digunakan
    const existingUser = await this.prisma.user.findUnique({
      where: { email: body.email },
      select: { id: true },
    });
    if (existingUser) {
      throw new RegisterError(
        'EMAIL_ALREADY_USED',
        'Email sudah digunakan',
        HttpStatus.CONFLICT,
      );
    }

    if (role === 'PENCARI') {
      return this.registerPencari(body);
    }

    // PENGAJAR via multipart/form-data
    if (!isMultipart) {
      throw new RegisterError(
        'IJAZAH_REQUIRED',
        'Pengajar wajib mengunggah ijazah (multipart/form-data)',
      );
    }

    return this.registerPengajar(body, files);
  }

  /* ------------------------------------------------------------------ */
  /* PENCARI (application/json)                                         */
  /* ------------------------------------------------------------------ */
  private async registerPencari(
    body: Record<string, any>,
  ): Promise<AuthSessionResponse> {
    // teacherType, ijazah, sertifikat tidak boleh dikirim untuk PENCARI
    if (
      body.teacherType !== undefined ||
      body.ijazah !== undefined ||
      body.sertifikat !== undefined
    ) {
      throw new RegisterError(
        'VALIDATION_ERROR',
        'PENCARI tidak boleh mengirim teacherType, ijazah, atau sertifikat',
      );
    }

    const user = await this.prisma.user.create({
      data: {
        name: body.name,
        email: body.email,
        password: await this.hashPassword(body.password),
        role: 'PENCARI',
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    return await this.buildResponse(user);
  }

  /* ------------------------------------------------------------------ */
  /* PENGAJAR (multipart/form-data)                                     */
  /* ------------------------------------------------------------------ */
  private async registerPengajar(
    body: Record<string, any>,
    files: ParsedFiles,
  ): Promise<AuthSessionResponse> {
    const ijazahFiles = files.ijazah ?? [];
    const sertifikatFiles = files.sertifikat ?? [];

    // ijazah: wajib, tepat satu file
    if (ijazahFiles.length === 0) {
      throw new RegisterError(
        'IJAZAH_REQUIRED',
        'Ijazah wajib diunggah untuk pendaftaran PENGAJAR',
      );
    }
    if (ijazahFiles.length > 1) {
      throw new RegisterError(
        'VALIDATION_ERROR',
        'Hanya diperbolehkan satu file ijazah',
      );
    }

    // sertifikat: 0–5 file
    if (sertifikatFiles.length > 5) {
      throw new RegisterError(
        'VALIDATION_ERROR',
        'Maksimal 5 file sertifikat',
      );
    }

    // Validasi semua file: tipe (berdasarkan isi) dan ukuran
    const allFiles: { file: UploadedFile; type: 'IJAZAH' | 'SERTIFIKAT' }[] = [
      ...ijazahFiles.map((f) => ({ file: f, type: 'IJAZAH' as const })),
      ...sertifikatFiles.map((f) => ({ file: f, type: 'SERTIFIKAT' as const })),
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
        // Deteksi tipe berdasarkan isi (magic bytes), simpan untuk disimpan ke DB
        const detectedMimeType = await this.detectMimeType(file.buffer);
        const allowed =
          detectedMimeType === 'application/pdf' ||
          detectedMimeType === 'image/jpeg';
        if (!allowed) {
          throw new RegisterError(
            'UNSUPPORTED_FILE_TYPE',
            `File ${file.originalname} harus berupa PDF atau JPG`,
          );
        }

        // Cek ukuran file
        if (file.size > MAX_FILE_SIZE) {
          throw new RegisterError(
            'FILE_TOO_LARGE',
            `File ${file.originalname} melebihi batas 5 MB`,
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

      // Satu transaksi untuk seluruh efek pendaftaran pengajar
      const result = await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            name: body.name,
            email: body.email,
            password: await this.hashPassword(body.password),
            role: 'PENGAJAR',
            isActive: true,
          },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            isActive: true,
            createdAt: true,
          },
        });

        const teacherProfile = await tx.teacherProfile.create({
          data: {
            userId: user.id,
            verificationStatus: 'MENUNGGU_PENINJAUAN',
            serviceRadiusKm: 5,
            hourlyRate: null,
            baseLatitude: null,
            baseLongitude: null,
          },
          select: {
            id: true,
            verificationStatus: true,
          },
        });

        const verificationSubmission =
          await tx.verificationSubmission.create({
            data: {
              teacherProfileId: teacherProfile.id,
              status: 'MENUNGGU_PENINJAUAN',
            },
            select: {
              id: true,
              status: true,
              submittedAt: true,
            },
          });

        const documents = await tx.verificationDocument.createManyAndReturn({
          data: fileMetas.map((m) => ({
            submissionId: verificationSubmission.id,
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

        return { user, teacherProfile, verificationSubmission, documents };
      });

      return await this.buildResponse(
        result.user,
        result.teacherProfile,
        {
          id: result.verificationSubmission.id,
          status: result.verificationSubmission.status,
          submittedAt: result.verificationSubmission.submittedAt.toISOString(),
          documents: result.documents.map((d) => ({
            id: d.id,
            type: d.type as 'IJAZAH' | 'SERTIFIKAT',
            fileName: d.fileName,
            mimeType: d.mimeType,
            sizeBytes: d.sizeBytes,
          })),
        },
      );
    } catch (error) {
      // Rollback file yang sudah terunggah ke UploadThing jika transaksi gagal
      if (uploadedKeys.length > 0) {
        try {
          await this.uploadthing.deleteFiles(uploadedKeys);
        } catch (cleanupError) {
          this.logger.error(
            'Gagal membersihkan file UploadThing setelah rollback',
            cleanupError,
          );
        }
      }
      throw error;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Validasi file                                                      */
  /* ------------------------------------------------------------------ */
  /**
   * Deteksi MIME type dari isi buffer (magic bytes).
   * Tidak mengandalkan ekstensi file.
   */
  private async detectMimeType(buffer: Buffer): Promise<string> {
    const pdfHeader = buffer.subarray(0, PDF_MAGIC.length);
    const jpgHeader = buffer.subarray(0, JPG_MAGIC.length);

    if (pdfHeader.equals(PDF_MAGIC)) {
      return 'application/pdf';
    }
    if (jpgHeader.equals(JPG_MAGIC)) {
      return 'image/jpeg';
    }

    // Fallback ke paket file-type jika magic bytes standar tidak cocok
    try {
      const { fileTypeFromBuffer } = await import('file-type');
      const ft = await fileTypeFromBuffer(buffer);
      if (ft) return ft.mime;
    } catch {
      // abaikan error fallback
    }

    return 'application/octet-stream';
  }

  /* ------------------------------------------------------------------ */
  /* Helper                                                             */
  /* ------------------------------------------------------------------ */
  private async hashPassword(password: string): Promise<string> {
    return hash(password, 10);
  }

  private async buildResponse(
    user: {
      id: string;
      name: string;
      email: string;
      role: string;
      isActive: boolean;
      createdAt: Date;
    },
    teacherProfile?: { id: string; verificationStatus: string },
    verificationSubmission?: {
      id: string;
      status: string;
      submittedAt: string;
      documents: Array<{
        id: string;
        type: string;
        fileName: string;
        mimeType: string;
        sizeBytes: number;
      }>;
    },
  ): Promise<AuthSessionResponse> {
    const accessToken = this.signAccessToken(user.id, user.role);
    const refreshToken = this.signRefreshToken(user.id);

    const tokenHash = this.hashRefreshToken(refreshToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await this.prisma.refreshToken.create({
      data: { userId: user.id, tokenHash, expiresAt },
    });

    const data: AuthSessionData = {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt.toISOString(),
      },
      accessToken,
      refreshToken,
      expiresIn: 900,
    };

    if (teacherProfile) {
      data.teacherProfile = {
        id: teacherProfile.id,
        verificationStatus: teacherProfile.verificationStatus,
      };
    }

    if (verificationSubmission) {
      data.verificationSubmission = verificationSubmission as VerificationSubmissionDto;
    }

    return { data };
  }

  private hashRefreshToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  private signAccessToken(userId: string, role: string): string {
    const secret = process.env.JWT_SECRET ?? 'dev-secret-change-me';
    return sign({ sub: userId, role }, secret, { expiresIn: '900s' });
  }

  private signRefreshToken(userId: string): string {
    const secret = process.env.JWT_REFRESH_SECRET ?? 'dev-refresh-secret-change-me';
    return sign({ sub: userId, type: 'refresh' }, secret, { expiresIn: '7d' });
  }
}
