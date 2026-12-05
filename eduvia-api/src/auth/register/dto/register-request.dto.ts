export interface RegisterRequestDto {
  name: string;
  email: string;
  password: string;
  role: 'PENCARI' | 'PENGAJAR';
  teacherType?: string;
}
