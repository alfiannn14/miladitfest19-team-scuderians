import axios from 'axios';
import type { AxiosInstance } from 'axios';

import type {
  ListVerificationQueueQuery,
  AdminSubmissionListResponse,
  AdminSubmissionDetailResponse,
  ApproveSubmissionRequest,
  RejectSubmissionRequest,
  TeacherSubmissionResponse,
} from '@/lib/validations';

const api: AxiosInstance = axios.create({
  baseURL: '',
  headers: {
    'Content-Type': 'application/json',
  },
});

const multipartApi: AxiosInstance = axios.create({
  baseURL: '',
});

/* ------------------------------------------------------------------ */
/* LIST ANTREAN VERIFIKASI                                            */
/* ------------------------------------------------------------------ */
export async function listSubmissions(
  query?: ListVerificationQueueQuery,
): Promise<AdminSubmissionListResponse> {
  const params = new URLSearchParams();
  if (query?.status) params.set('status', query.status);
  if (query?.sort) params.set('sort', query.sort);
  if (query?.page) params.set('page', query.page);
  if (query?.limit) params.set('limit', query.limit);

  const response = await api.get<AdminSubmissionListResponse>(
    `/api/admin/verification-submissions?${params.toString()}`,
  );
  return response.data;
}

/* ------------------------------------------------------------------ */
/* DETAIL PENGAJUAN VERIFIKASI                                        */
/* ------------------------------------------------------------------ */
export async function getSubmissionDetail(
  id: string,
): Promise<AdminSubmissionDetailResponse> {
  const response = await api.get<AdminSubmissionDetailResponse>(
    `/api/admin/verification-submissions/${id}`,
  );
  return response.data;
}

/* ------------------------------------------------------------------ */
/* SETUJUI PENGAJUAN                                                  */
/* ------------------------------------------------------------------ */
export async function approveSubmission(
  id: string,
  body: ApproveSubmissionRequest,
): Promise<AdminSubmissionDetailResponse> {
  const response = await api.post<AdminSubmissionDetailResponse>(
    `/api/admin/verification-submissions/${id}/approve`,
    body,
  );
  return response.data;
}

/* ------------------------------------------------------------------ */
/* TOLAK PENGAJUAN                                                    */
/* ------------------------------------------------------------------ */
export async function rejectSubmission(
  id: string,
  body: RejectSubmissionRequest,
): Promise<AdminSubmissionDetailResponse> {
  const response = await api.post<AdminSubmissionDetailResponse>(
    `/api/admin/verification-submissions/${id}/reject`,
    body,
  );
  return response.data;
}

/* ------------------------------------------------------------------ */
/* UNGGAH ULANG PENGAJUAN VERIFIKASI (PENGAJAR)                       */
/* ------------------------------------------------------------------ */
export async function resubmitVerification(
  formData: FormData,
): Promise<TeacherSubmissionResponse> {
  const response = await multipartApi.post<TeacherSubmissionResponse>(
    `/api/teacher/verification-submissions`,
    formData,
  );
  return response.data;
}

/* ------------------------------------------------------------------ */
/* HELPER: FORMAT UKURAN FILE                                         */
/* ------------------------------------------------------------------ */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/* ------------------------------------------------------------------ */
/* HELPER: FORMAT TANGGAL KE LOCALE INDONESIA                         */
/* ------------------------------------------------------------------ */
export function formatDateIndonesia(isoString: string | null): string {
  if (!isoString) return '-';
  return new Date(isoString).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/* ------------------------------------------------------------------ */
/* SIGNED URL UNTUK DOKUMEN                                           */
/* ------------------------------------------------------------------ */
export interface SignedUrlResponse {
  url: string;
  expiresIn: number;
}

export async function getDocumentSignedUrl(
  submissionId: string,
  documentId: string,
): Promise<SignedUrlResponse> {
  const response = await api.get<SignedUrlResponse>(
    `/api/admin/verification-submissions/${submissionId}/documents/${documentId}/url`,
  );
  return response.data;
}

/* ------------------------------------------------------------------ */
/* RIWAYAT & DETAIL PENGAJUAN (PENGAJAR)                              */
/* ------------------------------------------------------------------ */
export interface MySubmissionListResponse {
  data: Array<{
    id: string;
    status: string;
    submittedAt: string;
    reviewedAt: string | null;
    adminNote: string | null;
  }>;
  meta: { page: number; limit: number; total: number; totalPages?: number };
}

export async function listMySubmissions(query?: {
  page?: string;
  limit?: string;
}): Promise<MySubmissionListResponse> {
  const params = new URLSearchParams();
  if (query?.page) params.set('page', query.page);
  if (query?.limit) params.set('limit', query.limit);
  const response = await api.get<MySubmissionListResponse>(
    `/api/teachers/me/verification-submissions?${params.toString()}`,
  );
  return response.data;
}

export async function getMySubmission(
  id: string,
): Promise<TeacherSubmissionResponse> {
  const response = await api.get<TeacherSubmissionResponse>(
    `/api/teachers/me/verification-submissions/${id}`,
  );
  return response.data;
}
