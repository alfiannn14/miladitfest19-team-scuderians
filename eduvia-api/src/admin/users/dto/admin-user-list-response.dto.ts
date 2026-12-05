export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  avatar: string | null;
  createdAt: string;
  updatedAt: string;
  verificationStatus?: string | null;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AdminUserListResponse {
  data: AdminUser[];
  meta: PaginationMeta;
}

export interface AdminUserResponse {
  data: AdminUser;
}
