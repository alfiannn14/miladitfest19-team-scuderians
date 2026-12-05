import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../../auth/auth.guard.js';

/**
 * Guard untuk endpoint yang hanya boleh diakses oleh administrator (role ADMIN).
 * Memerlukan AuthGuard telah dijalankan terlebih dahulu (req.user terisi).
 */
@Injectable()
export class AdminGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();

    if (!req.user || req.user.role !== 'ADMIN') {
      throw new ForbiddenException({
        statusCode: 403,
        code: 'FORBIDDEN',
        message: 'Akses hanya untuk administrator',
      });
    }

    return true;
  }
}
