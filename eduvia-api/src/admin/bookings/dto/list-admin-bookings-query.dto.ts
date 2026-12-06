export type AdminBookingStatus =
  | 'MENUNGGU_KONFIRMASI'
  | 'DITERIMA'
  | 'DITOLAK'
  | 'SELESAI'
  | 'DIBATALKAN';

export interface ListAdminBookingsQuery {
  date?: string;
  status?: AdminBookingStatus;
  teacherId?: string;
  seekerId?: string;
  page?: string;
  limit?: string;
}
