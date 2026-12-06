import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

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
  BAD_REQUEST = 'BAD_REQUEST',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  USER_NOT_FOUND = 'USER_NOT_FOUND',
  NO_TEACHER_AVAILABLE = 'NO_TEACHER_AVAILABLE',
  EMAIL_ALREADY_USED = 'EMAIL_ALREADY_USED',
  SUBMISSION_NOT_REVISABLE = 'SUBMISSION_NOT_REVISABLE',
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
  METHOD_NOT_ALLOWED = 'METHOD_NOT_ALLOWED',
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
  [ErrorCode.BAD_REQUEST]: 400,
  [ErrorCode.VALIDATION_ERROR]: 422,
  [ErrorCode.USER_NOT_FOUND]: 404,
  [ErrorCode.NO_TEACHER_AVAILABLE]: 404,
  [ErrorCode.EMAIL_ALREADY_USED]: 422,
  [ErrorCode.SUBMISSION_NOT_REVISABLE]: 409,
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
  [ErrorCode.METHOD_NOT_ALLOWED]: 405,
  [ErrorCode.RATE_LIMITED]: 429,
  [ErrorCode.INTERNAL_ERROR]: 500,
};

/**
 * Filter global yang menangkap semua kesalahan dan mengubahnya menjadi respons
 * dengan `statusCode`, `code`, dan `message` yang konsisten dengan OpenAPI.
 *
 * `HttpException` yang sudah memiliki bentuk respons sendiri diteruskan apa adanya
 * agar kontrak endpoint yang sudah berjalan tidak berubah.
 */
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();

      const payload =
        typeof body === 'string'
          ? {
              statusCode: status,
              code:
                status === HttpStatus.TOO_MANY_REQUESTS
                  ? ErrorCode.RATE_LIMITED
                  : ErrorCode.BAD_REQUEST,
              message: body,
            }
          : body;

      response.status(status).json(payload);
      return;
    }

    const code =
      exception instanceof Error
        ? (exception as { code?: string }).code
        : undefined;
    const mappedStatus = code ? statusCodes[code] : undefined;
    const isServerError = mappedStatus === undefined;

    if (isServerError) {
      this.logger.error(
        `${request?.method ?? 'UNKNOWN'} ${request?.url ?? ''} - ${
          exception instanceof Error ? exception.message : String(exception)
        }`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    response.status(mappedStatus ?? HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: mappedStatus ?? HttpStatus.INTERNAL_SERVER_ERROR,
      code: isServerError ? ErrorCode.INTERNAL_ERROR : code,
      message: isServerError
        ? 'Terjadi kesalahan pada server'
        : (exception as Error).message,
    });
  }
}
