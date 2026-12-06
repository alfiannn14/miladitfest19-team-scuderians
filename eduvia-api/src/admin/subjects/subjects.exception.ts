import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Kunci error modul mata pelajaran yang konsisten dengan OpenAPI Spec:
 * - SUBJECT_ALREADY_EXISTS (422)
 * - SUBJECT_CODE_ALREADY_EXISTS (422)
 * - VALIDATION_ERROR (422)
 * - NOT_FOUND (404)
 */
export class SubjectError extends HttpException {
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
