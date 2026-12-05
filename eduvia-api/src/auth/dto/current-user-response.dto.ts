export interface CurrentUserResponse {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    isActive: boolean;
    createdAt: string;
  };
  teacherProfile?: {
    id: string;
    verificationStatus: string;
  };
}
