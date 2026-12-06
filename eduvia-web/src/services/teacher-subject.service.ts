import axios from 'axios';
import type { AxiosInstance } from 'axios';

import type {
  ReplaceTeacherSubjectsRequest,
  TeacherSubjectListResponse,
} from '@/lib/validations';

const api: AxiosInstance = axios.create({
  baseURL: '',
  headers: {
    'Content-Type': 'application/json',
  },
});

/* ------------------------------------------------------------------ */
/* BIDANG AJAR SAYA                                                   */
/* ------------------------------------------------------------------ */
export async function getMySubjects(): Promise<TeacherSubjectListResponse> {
  const response = await api.get<TeacherSubjectListResponse>(
    '/api/teachers/me/subjects',
  );
  return response.data;
}

/* ------------------------------------------------------------------ */
/* GANTI SELURUH BIDANG AJAR                                          */
/* ------------------------------------------------------------------ */
export async function replaceMySubjects(
  payload: ReplaceTeacherSubjectsRequest,
): Promise<TeacherSubjectListResponse> {
  const response = await api.put<TeacherSubjectListResponse>(
    '/api/teachers/me/subjects',
    payload,
  );
  return response.data;
}
