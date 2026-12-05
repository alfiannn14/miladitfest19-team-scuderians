export interface ApprovalChecks {
  checkReadable: boolean;
  checkNameMatches: boolean;
  checkSubjectMatches: boolean;
}

export interface ApproveSubmissionRequest {
  checks: ApprovalChecks;
}
