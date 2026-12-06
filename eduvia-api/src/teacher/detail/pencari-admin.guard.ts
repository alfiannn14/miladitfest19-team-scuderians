import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../../auth/auth.guard.js';

/**
 * Guard untuk endpoint detail pengajar yang boleh diakses PENCARI maupun ADMIN.
 * Memerlukan AuthGuard telah dijalankan terlebih dahulu (req.user terisi).
 */
@Injectable()
export class PencariAdminGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();

    if (!req.user || (req.user.role !== 'PENCARI' && req.user.role !== 'ADMIN')) {
      throw new ForbiddenException({
        statusCode: 403,
        code: 'FORBIDDEN',
        message: 'Akses hanya untuk pencari pengajar atau admin',
      });
    }

    return true;
  }
}