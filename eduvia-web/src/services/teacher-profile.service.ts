import axios from 'axios';
import type { AxiosInstance } from 'axios';

import type {
  TeacherProfileResponse,
  TeacherProfileSavedResponse,
  UpdateTeacherProfileRequest,
  ServiceAreaRequest,
  ServiceAreaResponse,
} from '@/lib/validations';

const api: AxiosInstance = axios.create({
  baseURL: '',
  headers: {
    'Content-Type': 'application/json',
  },
});

/* ------------------------------------------------------------------ */
/* PROFIL PENGAJAR SAYA                                               */
/* ------------------------------------------------------------------ */
export async function getMyTeacherProfile(): Promise<TeacherProfileResponse> {
  const response = await api.get<TeacherProfileResponse>(
    '/api/teachers/me/profile',
  );
  return response.data;
}

/* ------------------------------------------------------------------ */
/* PERBARUI SEBAGIAN PROFIL PENGAJAR                                  */
/* ------------------------------------------------------------------ */
export async function updateMyTeacherProfile(
  payload: UpdateTeacherProfileRequest,
): Promise<TeacherProfileSavedResponse> {
  const response = await api.patch<TeacherProfileSavedResponse>(
    '/api/teachers/me/profile',
    payload,
  );
  return response.data;
}

/* ------------------------------------------------------------------ */
/* GANTI SELURUH PROFIL PENGAJAR                                      */
/* ------------------------------------------------------------------ */
export async function replaceMyTeacherProfile(
  payload: UpdateTeacherProfileRequest,
): Promise<TeacherProfileSavedResponse> {
  const response = await api.put<TeacherProfileSavedResponse>(
    '/api/teachers/me/profile',
    payload,
  );
  return response.data;
}

/* ------------------------------------------------------------------ */
/* AREA LAYANAN (jalan pintas setara PATCH profil)                    */
/* ------------------------------------------------------------------ */
export async function updateMyServiceArea(
  payload: ServiceAreaRequest,
): Promise<ServiceAreaResponse> {
  const response = await api.put<ServiceAreaResponse>(
    '/api/teachers/me/service-area',
    payload,
  );
  return response.data;
}
