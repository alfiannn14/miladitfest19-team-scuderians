export type AdminBookingStatus =
  | 'MENUNGGU_KONFIRMASI'
  | 'DITERIMA'
  | 'DITOLAK'
  | 'SELESAI'
  | 'DIBATALKAN';

export interface AdminBookingListItem {
  id: string;
  seekerId: string;
  seekerName: string;
  seekerEmail: string;
  teacherId: string;
  teacherName: string;
  teacherEmail: string;
  status: AdminBookingStatus;
  subjectId: string;
  subjectName: string | null;
  jenjang: string;
  startAt: string;
  durationHours: number;
  totalPrice: number;
  createdAt: string;
}

export interface AdminBookingListResponse {
  data: AdminBookingListItem[];
  meta: {
    page: number;
    limit: number;
    total: number;
  };
}