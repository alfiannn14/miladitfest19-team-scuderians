export interface AdminBookingListItem {
  id: string;
  seekerId: string;
  seekerName: string;
  seekerEmail: string;
  teacherId: string;
  teacherName: string;
  teacherEmail: string;
  status: string;
  subject: string | null;
  scheduleAt: string | null;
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
