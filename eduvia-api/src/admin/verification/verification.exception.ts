import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Kunci error verifikasi yang konsisten dengan OpenAPI Spec:
 * - CHECKLIST_INCOMPLETE (422)
 * - SUBMISSION_ALREADY_REVIEWED (409)
 * - NOTE_REQUIRED (422)
 * - VALIDATION_ERROR (422)
 */
export class VerificationError extends HttpException {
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
