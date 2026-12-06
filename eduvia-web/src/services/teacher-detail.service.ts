import axios from 'axios';
import type { AxiosInstance } from 'axios';

import type {
  TeacherDetailResponse,
  DateAvailabilityResponse,
} from '@/lib/validations';

const api: AxiosInstance = axios.create({
  baseURL: '',
  headers: { 'Content-Type': 'application/json' },
});

/* Detail pengajar (PENCARI hanya melihat yang TERVERIFIKASI) */
export async function getTeacher(
  teacherId: string,
  coords?: { latitude: number; longitude: number },
): Promise<TeacherDetailResponse> {
  const params = new URLSearchParams();
  if (coords) {
    params.set('latitude', String(coords.latitude));
    params.set('longitude', String(coords.longitude));
  }
  const query = params.toString();
  const response = await api.get<TeacherDetailResponse>(
    `/api/teachers/${teacherId}${query ? `?${query}` : ''}`,
  );
  return response.data;
}

/* Slot tersedia pada tanggal tertentu */
export async function getTeacherAvailability(
  teacherId: string,
  date: string,
): Promise<DateAvailabilityResponse> {
  const response = await api.get<DateAvailabilityResponse>(
    `/api/teachers/${teacherId}/availability?date=${date}`,
  );
  return response.data;
}