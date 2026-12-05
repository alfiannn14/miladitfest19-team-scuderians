import { createRequire } from 'node:module';
import { Injectable, Logger, HttpStatus } from '@nestjs/common';
import { PrismaService } from '../prisma.service.js';
import { AuthError } from './auth.exception.js';
import {
  AuthSessionResponse,
  AuthSessionData,
} from './register/dto/auth-session-response.dto.js';
import { TokenPairResponse } from './dto/token-pair-response.dto.js';
import { CurrentUserResponse } from './dto/current-user-response.dto.js';

const require = createRequire(import.meta.url);
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const ACCESS_TTL_SECONDS = 900; // 15 menit
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 hari

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(private readonly prisma: PrismaService) {}

  /* ------------------------------------------------------------------ */
  /* LOGIN                                                              */
  /* ------------------------------------------------------------------ */
  async login(email: string, password: string): Promise<AuthSessionResponse> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { teacherProfile: true },
    });

    if (!user || !(await this.comparePassword(password, user.password))) {
      throw new AuthError(
        'INVALID_CREDENTIALS',
        'Email atau password salah',
        HttpStatus.UNAUTHORIZED,
      );
    }

    if (!user.isActive) {
      throw new AuthError(
        'ACCOUNT_INACTIVE',
        'Akun tidak aktif',
        HttpStatus.FORBIDDEN,
      );
    }

    // Pengajar harus sudah diverifikasi oleh admin sebelum bisa login
    if (
      user.role === 'PENGAJAR' &&
      (!user.teacherProfile || user.teacherProfile.verificationStatus !== 'TERVERIFIKASI')
    ) {
      throw new AuthError(
        'TEACHER_NOT_VERIFIED',
        'Akun pengajar belum diverifikasi oleh administrator',
        HttpStatus.FORBIDDEN,
      );
    }

    return this.buildSessionResponse(user);
  }

  /* ------------------------------------------------------------------ */
  /* REFRESH (rotation + reuse detection)                               */
  /* ------------------------------------------------------------------ */
  async refresh(refreshToken: string): Promise<TokenPairResponse> {
    const tokenHash = this.hashRefreshToken(refreshToken);

    const existing = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
    });

    // Token tidak dikenal sama sekali
    if (!existing) {
      throw new AuthError(
        'INVALID_TOKEN',
        'Refresh token tidak valid',
        HttpStatus.UNAUTHORIZED,
      );
    }

    // Token dicabut sebelumnya -> deteksi reuse (token mungkin dicuri)
    if (existing.revoked) {
      await this.revokeAllForUser(existing.userId);
      throw new AuthError(
        'INVALID_TOKEN',
        'Refresh token telah digunakan ulang, semua sesi dicabut',
        HttpStatus.UNAUTHORIZED,
      );
    }

    // Token kedaluwarsa
    if (existing.expiresAt < new Date()) {
      throw new AuthError(
        'INVALID_TOKEN',
        'Refresh token kedaluwarsa',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id: existing.userId },
    });
    if (!user || !user.isActive) {
      throw new AuthError(
        'INVALID_TOKEN',
        'Pengguna tidak valid atau tidak aktif',
        HttpStatus.UNAUTHORIZED,
      );
    }

    // Rotasi: hapus token lama, terbitkan pasangan baru
    await this.prisma.refreshToken.delete({
      where: { id: existing.id },
    });

    return this.createTokenPair(user);
  }

  /* ------------------------------------------------------------------ */
  /* LOGOUT (idempotent: selalu 204)                                    */
  /* ------------------------------------------------------------------ */
  async logout(refreshToken: string): Promise<void> {
    const tokenHash = this.hashRefreshToken(refreshToken);

    const existing = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
    });

    // Cabut hanya jika ditemukan dan belum dicabut.
    // Jika tidak valid / milik user lain / sudah dicabut -> tetap 204 (idempotent).
    if (existing && !existing.revoked) {
      await this.prisma.refreshToken.update({
        where: { id: existing.id },
        data: { revoked: true },
      });
    }
  }

  /* ------------------------------------------------------------------ */
  /* ME                                                                 */
  /* ------------------------------------------------------------------ */
  async me(userId: string): Promise<CurrentUserResponse> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        teacherProfile: {
          include: { verificationSubmission: { include: { documents: true } } },
        },
      },
    });

    if (!user) {
      throw new AuthError(
        'USER_NOT_FOUND',
        'Pengguna tidak ditemukan',
        HttpStatus.NOT_FOUND,
      );
    }

    const response: CurrentUserResponse = {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt.toISOString(),
      },
    };

    // Untuk PENGAJAR sertakan teacherProfile (selalu ada karena dibuat saat pendaftaran)
    if (user.teacherProfile) {
      response.teacherProfile = {
        id: user.teacherProfile.id,
        verificationStatus: user.teacherProfile.verificationStatus,
      };

      // PENGAJAR: sertakan submission verifikasi terbaru (satu submission per guru)
      if (user.teacherProfile.verificationSubmission) {
        const s = user.teacherProfile.verificationSubmission;
        response.verificationSubmission = {
          id: s.id,
          status: s.status,
          submittedAt: s.submittedAt.toISOString(),
          reviewedAt: s.reviewedAt?.toISOString() ?? null,
          adminNote: s.adminNote ?? null,
          documents: s.documents.map((d: any) => ({
            id: d.id,
            type: d.type as 'IJAZAH' | 'SERTIFIKAT',
            fileName: d.fileName,
            mimeType: d.mimeType,
            sizeBytes: d.sizeBytes,
          })),
        };
      }
    }

    return response;
  }

  /* ------------------------------------------------------------------ */
  /* Helpers                                                            */
  /* ------------------------------------------------------------------ */
  private async buildSessionResponse(user: {
    id: string;
    name: string;
    email: string;
    role: string;
    isActive: boolean;
    createdAt: Date;
  }): Promise<AuthSessionResponse> {
    const { accessToken, refreshToken, expiresIn } = await this.createTokenPair(
      user,
    );

    const userWithProfile = await this.prisma.user.findUnique({
      where: { id: user.id },
      include: { teacherProfile: true },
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
      expiresIn,
    };

    if (userWithProfile?.teacherProfile) {
      data.teacherProfile = {
        id: userWithProfile.teacherProfile.id,
        verificationStatus: userWithProfile.teacherProfile.verificationStatus,
      };
    }

    return { data };
  }

  private async createTokenPair(user: {
    id: string;
    role: string;
  }): Promise<{
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
  }> {
    const accessToken = this.signAccessToken(user.id, user.role);
    const refreshToken = this.signRefreshToken(user.id);

    const tokenHash = this.hashRefreshToken(refreshToken);
    const expiresAt = new Date(Date.now() + REFRESH_TTL_MS);

    await this.prisma.refreshToken.create({
      data: { userId: user.id, tokenHash, expiresAt },
    });

    return { accessToken, refreshToken, expiresIn: ACCESS_TTL_SECONDS };
  }

  private signAccessToken(userId: string, role: string): string {
    const secret = process.env.JWT_SECRET ?? 'dev-secret-change-me';
    return jwt.sign({ sub: userId, role }, secret, { expiresIn: `${ACCESS_TTL_SECONDS}s` });
  }

  private signRefreshToken(userId: string): string {
    const secret = process.env.JWT_REFRESH_SECRET ?? 'dev-refresh-secret-change-me';
    return jwt.sign({ sub: userId, type: 'refresh' }, secret, { expiresIn: '7d' });
  }

  private async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 10);
  }

  private hashRefreshToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  private async comparePassword(plain: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plain, hash);
  }

  private async revokeAllForUser(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revoked: false },
      data: { revoked: true },
    });
  }
}
