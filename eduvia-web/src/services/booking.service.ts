import axios from 'axios';
import type { AxiosInstance } from 'axios';

import type {
  BookingDetailResponse,
  BookingListResponse,
  BookingQuoteRequest,
  BookingQuoteResponse,
  CreateBookingRequest,
  ListBookingsQuery,
  RejectBookingRequest,
} from '@/lib/validations';

const api: AxiosInstance = axios.create({
  baseURL: '',
  headers: {
    'Content-Type': 'application/json',
  },
});

function buildQuery(query: ListBookingsQuery): string {
  const params = new URLSearchParams();
  if (query.tab) params.set('tab', query.tab);
  if (query.status) params.set('status', query.status);
  if (query.page) params.set('page', query.page);
  if (query.limit) params.set('limit', query.limit);
  const value = params.toString();
  return value ? `?${value}` : '';
}

/* ------------------------------------------------------------------ */
/* ESTIMASI BIAYA                                                     */
/* ------------------------------------------------------------------ */
export async function quoteBooking(
  payload: BookingQuoteRequest,
): Promise<BookingQuoteResponse> {
  const response = await api.post<BookingQuoteResponse>(
    '/api/bookings/quote',
    payload,
  );
  return response.data;
}

/* ------------------------------------------------------------------ */
/* BUAT BOOKING (PENCARI)                                             */
/* ------------------------------------------------------------------ */
export async function createBooking(
  payload: CreateBookingRequest,
): Promise<BookingDetailResponse> {
  const response = await api.post<BookingDetailResponse>('/api/bookings', payload);
  return response.data;
}

/* ------------------------------------------------------------------ */
/* DAFTAR BOOKING PENCARI                                             */
/* ------------------------------------------------------------------ */
export async function listBookings(
  query: ListBookingsQuery = {},
): Promise<BookingListResponse> {
  const response = await api.get<BookingListResponse>(
    `/api/bookings${buildQuery(query)}`,
  );
  return response.data;
}

/* ------------------------------------------------------------------ */
/* DAFTAR BOOKING PENGAJAR                                            */
/* ------------------------------------------------------------------ */
export async function listTeacherBookings(
  query: ListBookingsQuery = {},
): Promise<BookingListResponse> {
  const response = await api.get<BookingListResponse>(
    `/api/teacher/bookings${buildQuery(query)}`,
  );
  return response.data;
}

/* ------------------------------------------------------------------ */
/* DETAIL BOOKING                                                     */
/* ------------------------------------------------------------------ */
export async function getBooking(id: string): Promise<BookingDetailResponse> {
  const response = await api.get<BookingDetailResponse>(`/api/bookings/${id}`);
  return response.data;
}

export async function getTeacherBooking(
  id: string,
): Promise<BookingDetailResponse> {
  const response = await api.get<BookingDetailResponse>(
    `/api/teacher/bookings/${id}`,
  );
  return response.data;
}

/* ------------------------------------------------------------------ */
/* AKSI BOOKING                                                       */
/* ------------------------------------------------------------------ */
export async function cancelBooking(id: string): Promise<BookingDetailResponse> {
  const response = await api.post<BookingDetailResponse>(
    `/api/bookings/${id}/cancel`,
  );
  return response.data;
}

export async function acceptBooking(id: string): Promise<BookingDetailResponse> {
  const response = await api.post<BookingDetailResponse>(
    `/api/bookings/${id}/accept`,
  );
  return response.data;
}

export async function rejectBooking(
  id: string,
  payload: RejectBookingRequest = {},
): Promise<BookingDetailResponse> {
  const response = await api.post<BookingDetailResponse>(
    `/api/bookings/${id}/reject`,
    payload,
  );
  return response.data;
}

export async function completeBooking(
  id: string,
): Promise<BookingDetailResponse> {
  const response = await api.post<BookingDetailResponse>(
    `/api/bookings/${id}/complete`,
  );
  return response.data;
}