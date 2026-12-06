import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Kunci error booking yang konsisten dengan OpenAPI Spec & GlobalExceptionFilter:
 * - VALIDATION_ERROR (422)
 * - NOT_FOUND (404)
 * - TEACHER_NOT_BOOKABLE / SUBJECT_NOT_OFFERED / OUT_OF_SERVICE_AREA / OUTSIDE_AVAILABILITY (422)
 * - SCHEDULE_CONFLICT / INVALID_STATUS_TRANSITION (409)
 * - SESSION_NOT_STARTED (422)
 */
export class BookingError extends HttpException {
  public readonly code: string;

  constructor(
    code: string,
    message: string,
    status: HttpStatus = HttpStatus.UNPROCESSABLE_ENTITY,
  ) {
    super(
      {
        statusCode: status,
        code,
        message,
      },
      status,
    );
    this.code = code;
  }
}