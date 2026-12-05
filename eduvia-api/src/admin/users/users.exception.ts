import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Kunci error pengguna admin yang konsisten dengan OpenAPI Spec:
 * - CANNOT_DEACTIVATE_SELF (422)
 * - VALIDATION_ERROR (422)
 * - NOT_FOUND (404)
 */
export class UserError extends HttpException {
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
