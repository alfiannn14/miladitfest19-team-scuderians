import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Kunci error pendaftaran yang konsisten dengan OpenAPI Spec:
 * - ROLE_NOT_ALLOWED, IJAZAH_REQUIRED, VALIDATION_ERROR (422)
 * - EMAIL_ALREADY_USED (409)
 * - FILE_TOO_LARGE, UNSUPPORTED_FILE_TYPE (422)
 */
export class RegisterError extends HttpException {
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
