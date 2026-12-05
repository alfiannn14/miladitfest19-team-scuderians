export interface VerificationDocumentDto {
  id: string;
  type: 'IJAZAH' | 'SERTIFIKAT';
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface VerificationSubmissionDto {
  id: string;
  status: string;
  submittedAt: string;
  reviewedAt: string | null;
  adminNote: string | null;
  documents: VerificationDocumentDto[];
}

export interface CurrentUserResponse {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    isActive: boolean;
    createdAt: string;
  };
  teacherProfile?: {
    id: string;
    verificationStatus: string;
  };
  verificationSubmission?: VerificationSubmissionDto;
}
