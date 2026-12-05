import { ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';

/**
 * Enum error codes yang konsisten dengan ErrorCode di OpenAPI Spec (kebersihan kontrak).
 */
export enum ErrorCode {
  INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
  ACCOUNT_INACTIVE = 'ACCOUNT_INACTIVE',
  INVALID_TOKEN = 'INVALID_TOKEN',
  UNAUTHENTICATED = 'UNAUTHENTICATED',
  FORBIDDEN = 'FORBIDDEN',
  NOT_FOUND = 'NOT_FOUND',
  NO_TEACHER_AVAILABLE = 'NO_TEACHER_AVAILABLE',
  EMAIL_ALREADY_USED = 'EMAIL_ALREADY_USED',
  SCHEDULE_CONFLICT = 'SCHEDULE_CONFLICT',
  INVALID_STATUS_TRANSITION = 'INVALID_STATUS_TRANSITION',
  SUBMISSION_ALREADY_PENDING = 'SUBMISSION_ALREADY_PENDING',
  ALREADY_VERIFIED = 'ALREADY_VERIFIED',
  SUBMISSION_ALREADY_REVIEWED = 'SUBMISSION_ALREADY_REVIEWED',
  ROLE_NOT_ALLOWED = 'ROLE_NOT_ALLOWED',
  TEACHER_NOT_BOOKABLE = 'TEACHER_NOT_BOOKABLE',
  SUBJECT_NOT_OFFERED = 'SUBJECT_NOT_OFFERED',
  OUT_OF_SERVICE_AREA = 'OUT_OF_SERVICE_AREA',
  OUTSIDE_AVAILABILITY = 'OUTSIDE_AVAILABILITY',
  SESSION_NOT_STARTED = 'SESSION_NOT_STARTED',
  IJAZAH_REQUIRED = 'IJAZAH_REQUIRED',
  FILE_TOO_LARGE = 'FILE_TOO_LARGE',
  UNSUPPORTED_FILE_TYPE = 'UNSUPPORTED_FILE_TYPE',
  CHECKLIST_INCOMPLETE = 'CHECKLIST_INCOMPLETE',
  NOTE_REQUIRED = 'NOTE_REQUIRED',
  CANNOT_DEACTIVATE_SELF = 'CANNOT_DEACTIVATE_SELF',
  RATE_LIMITED = 'RATE_LIMITED',
  INTERNAL_ERROR = 'INTERNAL_ERROR',
}

const statusCodes: Record<string, number> = {
  [ErrorCode.INVALID_CREDENTIALS]: 401,
  [ErrorCode.ACCOUNT_INACTIVE]: 403,
  [ErrorCode.INVALID_TOKEN]: 401,
  [ErrorCode.UNAUTHENTICATED]: 401,
  [ErrorCode.FORBIDDEN]: 403,
  [ErrorCode.NOT_FOUND]: 404,
  [ErrorCode.NO_TEACHER_AVAILABLE]: 404,
  [ErrorCode.EMAIL_ALREADY_USED]: 422,
  [ErrorCode.SCHEDULE_CONFLICT]: 409,
  [ErrorCode.INVALID_STATUS_TRANSITION]: 409,
  [ErrorCode.SUBMISSION_ALREADY_PENDING]: 409,
  [ErrorCode.ALREADY_VERIFIED]: 409,
  [ErrorCode.SUBMISSION_ALREADY_REVIEWED]: 409,
  [ErrorCode.ROLE_NOT_ALLOWED]: 400,
  [ErrorCode.TEACHER_NOT_BOOKABLE]: 422,
  [ErrorCode.SUBJECT_NOT_OFFERED]: 422,
  [ErrorCode.OUT_OF_SERVICE_AREA]: 422,
  [ErrorCode.OUTSIDE_AVAILABILITY]: 422,
  [ErrorCode.CANNOT_DEACTIVATE_SELF]: 422,
  [ErrorCode.RATE_LIMITED]: 429,
  [ErrorCode.INTERNAL_ERROR]: 500,
};

/**
 * Filter global yang menangkap semua kesalahan dan mengubahnya menjadi HttpException
 * dengan statusCode dan code sesuai ErrorCode di OpenAPI.
 */
export class GlobalExceptionFilter implements ExceptionFilter {
  filter(
    context: ExecutionContext,
    error: unknown,
    host: ArgumentsHost,
  ): Promise<HttpException> {
    return this.catch(host);
  },

  catch(host: ArgumentsHost): Promise<HttpException> {
    const err = host?.error;
    const code =
      err instanceof Error ? ((err as { code?: string }).code ?? '') : '';
    const statusCode = statusCodes[code] ?? 500;
    const message = err instanceof Error ? err.message : String(err);
    return new HttpException(statusCode, code, message);
  },
}
