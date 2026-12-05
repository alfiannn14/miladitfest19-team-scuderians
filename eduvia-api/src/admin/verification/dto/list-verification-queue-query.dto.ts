export interface ListVerificationQueueQuery {
  status?: 'MENUNGGU_PENINJAUAN' | 'TERVERIFIKASI' | 'DITOLAK' | 'PERLU_PERBAIKAN';
  sort?: 'submittedAt:asc' | 'submittedAt:desc';
  page?: string;
  limit?: string;
}
