import axios from 'axios';
import type { AxiosInstance } from 'axios';

import type {
  TeacherMatchRequest,
  TeacherMatchResponse,
} from '@/lib/validations';

const api: AxiosInstance = axios.create({
  baseURL: '',
  headers: {
    'Content-Type': 'application/json',
  },
});

/* ------------------------------------------------------------------ */
/* CARI PENGAJAR TERDEKAT                                             */
/* ------------------------------------------------------------------ */
export async function matchTeacher(
  payload: TeacherMatchRequest,
): Promise<TeacherMatchResponse> {
  const response = await api.post<TeacherMatchResponse>(
    '/api/teachers/match',
    payload,
  );
  return response.data;
}
