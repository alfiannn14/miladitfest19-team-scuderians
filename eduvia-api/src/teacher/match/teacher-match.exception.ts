import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Kunci error pencarian pengajar:
 * - VALIDATION_ERROR (422)
 * - NO_TEACHER_AVAILABLE (404)
 */
export class TeacherMatchError extends HttpException {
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
