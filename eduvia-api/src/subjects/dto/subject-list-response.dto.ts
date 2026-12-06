export interface SubjectSummary {
  id: string;
  name: string;
}

export interface SubjectListResponse {
  data: SubjectSummary[];
}
