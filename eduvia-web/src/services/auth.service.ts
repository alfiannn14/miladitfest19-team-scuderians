import { api } from '@/lib/api';
import { setTokens } from '@/lib/auth';
import type { RegisterPencariInput, RegisterPengajarInput } from '@/lib/validations';

export interface AuthSessionData {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    isActive: boolean;
    createdAt: string;
  };
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  teacherProfile?: {
    id: string;
    verificationStatus: string;
  };
  verificationSubmission?: {
    id: string;
    status: string;
    submittedAt: string;
    documents: Array<{
      id: string;
      type: string;
      fileName: string;
      mimeType: string;
      sizeBytes: number;
    }>;
  };
}

export interface RegisterErrorResponse {
  statusCode: number;
  code: string;
  message: string;
}

export interface RegisterResponse {
  data: AuthSessionData;
}

export async function registerPencari(
  input: RegisterPencariInput,
): Promise<RegisterResponse> {
  const payload = {
    name: input.name,
    email: input.email,
    password: input.password,
    role: input.role,
  };
  const response = await api.post<RegisterResponse>('/auth/register', payload);
  const { accessToken, refreshToken } = response.data.data;
  setTokens(accessToken, refreshToken);
  return response.data;
}

export async function registerPengajar(
  input: RegisterPengajarInput,
): Promise<RegisterResponse> {
  const rest = {
    name: input.name,
    email: input.email,
    password: input.password,
    role: input.role,
    ijazah: input.ijazah,
    sertifikat: input.sertifikat,
  };
  const formData = new FormData();
  formData.append('name', rest.name);
  formData.append('email', rest.email);
  formData.append('password', rest.password);
  formData.append('role', rest.role);
  formData.append('ijazah', rest.ijazah);
  (rest.sertifikat as File[]).forEach((file) => {
    formData.append('sertifikat', file);
  });

  const response = await api.post<RegisterResponse>('/auth/register', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  const { accessToken, refreshToken } = response.data.data;
  setTokens(accessToken, refreshToken);
  return response.data;
}

export function extractErrorCode(error: unknown): string | null {
  if (error && typeof error === 'object' && 'response' in error) {
    const response = (error as { response?: { data?: unknown } }).response;
    const data = response?.data as RegisterErrorResponse | undefined;
    return data?.code ?? null;
  }
  return null;
}
