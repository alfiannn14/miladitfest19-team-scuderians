export interface VerificationDocumentDto {
  id: string;
  type: 'IJAZAH' | 'SERTIFIKAT';
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface TeacherSubmissionResponse {
  id: string;
  status: string;
  submittedAt: string;
  reviewedAt: string | null;
  adminNote: string | null;
  documents: VerificationDocumentDto[];
}
