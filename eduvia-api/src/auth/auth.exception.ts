import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Kunci error autentikasi yang konsisten dengan OpenAPI Spec:
 * - INVALID_CREDENTIALS (401)
 * - ACCOUNT_INACTIVE (403)
 * - INVALID_TOKEN (401)
 * - UNAUTHENTICATED (401)
 */
export class AuthError extends HttpException {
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
