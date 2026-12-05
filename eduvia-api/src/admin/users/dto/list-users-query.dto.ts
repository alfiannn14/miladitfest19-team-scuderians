export interface ListUsersQuery {
  role?: 'PENCARI' | 'PENGAJAR' | 'ADMIN';
  isActive?: string;
  q?: string;
  page?: string;
  limit?: string;
}
