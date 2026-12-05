export interface VerificationDocumentDto {
  id: string;
  type: 'IJAZAH' | 'SERTIFIKAT';
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface TeacherProfileDto {
  id: string;
  verificationStatus: string;
}

export interface VerificationSubmissionDto {
  id: string;
  status: string;
  submittedAt: string;
  documents: VerificationDocumentDto[];
}

export interface AuthSessionData {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    isActive: boolean;
    createdAt: string;
  };
  teacherProfile?: TeacherProfileDto;
  verificationSubmission?: VerificationSubmissionDto;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface AuthSessionResponse {
  data: AuthSessionData;
}
