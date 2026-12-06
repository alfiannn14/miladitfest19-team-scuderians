import axios from 'axios';
import type { AxiosInstance } from 'axios';

import type {
  AdminDashboardResponse,
  AdminBookingListResponse,
  AdminUserListResponse,
  AdminUserResponse,
  UpdateUserStatusRequest,
} from '@/lib/validations';

const api: AxiosInstance = axios.create({
  baseURL: '',
  headers: { 'Content-Type': 'application/json' },
});

function buildQuery(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, value);
  }
  const value = search.toString();
  return value ? `?${value}` : '';
}

/* Ringkasan dashboard admin */
export async function getAdminDashboard(): Promise<AdminDashboardResponse> {
  const response = await api.get<AdminDashboardResponse>('/api/admin/dashboard');
  return response.data;
}

/* Pantau pemesanan (baca saja) */
export async function listAllBookings(query: {
  date?: string;
  status?: string;
  teacherId?: string;
  seekerId?: string;
  page?: string;
  limit?: string;
}): Promise<AdminBookingListResponse> {
  const response = await api.get<AdminBookingListResponse>(
    `/api/admin/bookings${buildQuery(query)}`,
  );
  return response.data;
}

/* Daftar akun */
export async function listUsers(query: {
  role?: string;
  isActive?: string;
  q?: string;
  page?: string;
  limit?: string;
}): Promise<AdminUserListResponse> {
  const response = await api.get<AdminUserListResponse>(
    `/api/admin/users${buildQuery(query)}`,
  );
  return response.data;
}

/* Aktifkan / nonaktifkan akun */
export async function updateUserStatus(
  userId: string,
  payload: UpdateUserStatusRequest,
): Promise<AdminUserResponse> {
  const response = await api.patch<AdminUserResponse>(
    `/api/admin/users/${userId}`,
    payload,
  );
  return response.data;
}