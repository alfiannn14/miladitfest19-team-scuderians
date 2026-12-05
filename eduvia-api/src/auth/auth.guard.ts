import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const jwt = require('jsonwebtoken');

export interface AuthenticatedRequest extends Request {
  user?: { userId: string; role: string };
}

/**
 * Guard untuk endpoint yang membutuhkan akses terautentikasi (mis. GET /auth/me).
 * Memverifikasi JWT access token dari header Authorization: Bearer <token>.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException({
        statusCode: 401,
        code: 'UNAUTHENTICATED',
        message: 'Token autentikasi diperlukan',
      });
    }

    const token = authHeader.slice(7);
    try {
      const secret = process.env.JWT_SECRET ?? 'dev-secret-change-me';
      const payload = jwt.verify(token, secret) as {
        sub: string;
        role: string;
      };
      req.user = { userId: payload.sub, role: payload.role };
      return true;
    } catch {
      throw new UnauthorizedException({
        statusCode: 401,
        code: 'INVALID_TOKEN',
        message: 'Token tidak valid atau kedaluwarsa',
      });
    }
  }
}
