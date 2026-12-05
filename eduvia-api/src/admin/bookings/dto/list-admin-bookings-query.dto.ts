export interface ListAdminBookingsQuery {
  date?: string;
  status?: 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';
  teacherId?: string;
  seekerId?: string;
  page?: string;
  limit?: string;
}
