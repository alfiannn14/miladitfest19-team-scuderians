export interface RejectionChecks {
  checkReadable: boolean;
  checkNameMatches: boolean;
  checkSubjectMatches: boolean;
}

export interface RejectSubmissionRequest {
  adminNote: string;
  checks: RejectionChecks;
}
