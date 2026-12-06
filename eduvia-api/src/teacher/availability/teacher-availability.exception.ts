import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Kunci error modul jadwal pengajar:
 * - VALIDATION_ERROR (422)
 * - NOT_FOUND (404)
 */
export class TeacherAvailabilityError extends HttpException {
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
