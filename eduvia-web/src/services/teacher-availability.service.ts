import axios from 'axios';
import type { AxiosInstance } from 'axios';

import type {
  AvailabilityListResponse,
  ReplaceAvailabilitiesRequest,
} from '@/lib/validations';

const api: AxiosInstance = axios.create({
  baseURL: '',
  headers: {
    'Content-Type': 'application/json',
  },
});

/* ------------------------------------------------------------------ */
/* JADWAL KETERSEDIAAN SAYA                                           */
/* ------------------------------------------------------------------ */
export async function getMyAvailabilities(): Promise<AvailabilityListResponse> {
  const response = await api.get<AvailabilityListResponse>(
    '/api/teachers/me/availabilities',
  );
  return response.data;
}

/* ------------------------------------------------------------------ */
/* GANTI SELURUH JADWAL KETERSEDIAAN                                  */
/* ------------------------------------------------------------------ */
export async function replaceMyAvailabilities(
  payload: ReplaceAvailabilitiesRequest,
): Promise<AvailabilityListResponse> {
  const response = await api.put<AvailabilityListResponse>(
    '/api/teachers/me/availabilities',
    payload,
  );
  return response.data;
}
