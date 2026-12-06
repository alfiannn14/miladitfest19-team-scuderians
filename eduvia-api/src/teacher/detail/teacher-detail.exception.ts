import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Kunci error detail pengajar:
 * - VALIDATION_ERROR (422)
 * - NOT_FOUND (404)
 */
export class TeacherDetailError extends HttpException {
  public readonly code: string;

  constructor(
    code: string,
    message: string,
    status: HttpStatus = HttpStatus.NOT_FOUND,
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