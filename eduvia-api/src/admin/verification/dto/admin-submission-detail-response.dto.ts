export interface VerificationDocumentDto {
  id: string;
  type: 'IJAZAH' | 'SERTIFIKAT';
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface AdminSubmissionDetailResponse {
  id: string;
  teacherProfileId: string;
  teacherName: string;
  teacherEmail: string;
  status: string;
  submittedAt: string;
  reviewerId: string | null;
  reviewedAt: string | null;
  verifiedAt: string | null;
  adminNote: string | null;
  documents: VerificationDocumentDto[];
}
