export interface VerificationDocumentDto {
  id: string;
  type: 'IJAZAH' | 'SERTIFIKAT';
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface SubmissionListItem {
  id: string;
  teacherProfileId: string;
  teacherName: string;
  teacherEmail: string;
  status: string;
  submittedAt: string;
  documents: VerificationDocumentDto[];
}

export interface AdminSubmissionListResponse {
  data: SubmissionListItem[];
  meta: {
    page: number;
    limit: number;
    total: number;
  };
}
