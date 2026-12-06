import axios from 'axios';
import type { AxiosInstance } from 'axios';

import type {
  ListSubjectsQuery,
  SubjectInput,
  SubjectListResponse,
  SubjectResponse,
  CreateSubjectRequest,
  UpdateSubjectRequest,
} from '@/lib/validations';

const api: AxiosInstance = axios.create({
  baseURL: '',
  headers: {
    'Content-Type': 'application/json',
  },
});

/* ------------------------------------------------------------------ */
/* DAFTAR MATA PELAJARAN                                              */
/* ------------------------------------------------------------------ */
export async function listSubjects(
  query?: ListSubjectsQuery,
): Promise<SubjectListResponse> {
  const params = new URLSearchParams();
  if (query?.search) params.set('search', query.search);
  if (query?.isActive) params.set('isActive', query.isActive);
  if (query?.page) params.set('page', query.page);
  if (query?.limit) params.set('limit', query.limit);

  const response = await api.get<SubjectListResponse>(
    `/api/admin/subjects?${params.toString()}`,
  );
  return response.data;
}

/* ------------------------------------------------------------------ */
/* DETAIL MATA PELAJARAN                                              */
/* ------------------------------------------------------------------ */
export async function getSubject(id: string): Promise<SubjectResponse> {
  const response = await api.get<SubjectResponse>(`/api/admin/subjects/${id}`);
  return response.data;
}

/* ------------------------------------------------------------------ */
/* BUAT MATA PELAJARAN                                                */
/* ------------------------------------------------------------------ */
export async function createSubject(
  input: SubjectInput,
): Promise<SubjectResponse> {
  const payload: CreateSubjectRequest = {
    name: input.name.trim(),
    code: input.code?.trim() ? input.code.trim().toUpperCase() : null,
    isActive: input.isActive,
  };

  const response = await api.post<SubjectResponse>(
    '/api/admin/subjects',
    payload,
  );
  return response.data;
}

/* ------------------------------------------------------------------ */
/* PERBARUI MATA PELAJARAN                                            */
/* ------------------------------------------------------------------ */
export async function updateSubject(
  id: string,
  input: Partial<SubjectInput>,
): Promise<SubjectResponse> {
  const payload: UpdateSubjectRequest = {};
  if (input.name !== undefined) payload.name = input.name.trim();
  if (input.code !== undefined) {
    payload.code = input.code.trim() ? input.code.trim().toUpperCase() : null;
  }
  if (input.isActive !== undefined) payload.isActive = input.isActive;

  const response = await api.patch<SubjectResponse>(
    `/api/admin/subjects/${id}`,
    payload,
  );
  return response.data;
}

/* ------------------------------------------------------------------ */
/* HAPUS (NONAKTIFKAN) MATA PELAJARAN                                 */
/* ------------------------------------------------------------------ */
export async function deleteSubject(id: string): Promise<SubjectResponse> {
  const response = await api.delete<SubjectResponse>(
    `/api/admin/subjects/${id}`,
  );
  return response.data;
}
