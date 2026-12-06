export interface SubjectItem {
  id: string;
  name: string;
  code: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SubjectListMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface SubjectListResponse {
  data: SubjectItem[];
  meta: SubjectListMeta;
}

export interface SubjectResponse {
  data: SubjectItem;
}
