import axios from 'axios';
import type { RegisterPencariInput, RegisterPengajarInput, VerificationSubmissionDto } from '@/lib/validations';

const internalApi = axios.create({
  baseURL: '',
  headers: { 'Content-Type': 'application/json' },
});

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
}

export interface AuthSessionData {
  user: AuthUser;
  teacherProfile?: {
    id: string;
    verificationStatus: string;
  };
  verificationSubmission?: VerificationSubmissionDto;
}

export interface CurrentUserResult {
  user: AuthUser;
  teacherProfile?: {
    id: string;
    verificationStatus: string;
  };
  verificationSubmission?: VerificationSubmissionDto;
}

export function parseCurrentUser(raw: AuthSessionData): CurrentUserResult {
  return {
    user: raw.user,
    teacherProfile: raw.teacherProfile,
    verificationSubmission: raw.verificationSubmission,
  };
}

export interface AuthResponse {
  data: AuthSessionData;
}

export interface RegisterErrorResponse {
  statusCode: number;
  code: string;
  message: string;
}

/* ------------------------------------------------------------------ */
/* LOGIN                                                              */
/* ------------------------------------------------------------------ */
export async function login(
  email: string,
  password: string,
): Promise<AuthResponse> {
  const response = await internalApi.post<AuthResponse>('/api/auth/login', {
    email,
    password,
  });
  return response.data;
}

/* ------------------------------------------------------------------ */
/* REGISTER                                                           */
/* ------------------------------------------------------------------ */
export async function registerPencari(
  input: RegisterPencariInput,
): Promise<AuthResponse> {
  const payload = {
    name: input.name,
    email: input.email,
    password: input.password,
    role: input.role,
  };
  const response = await internalApi.post<AuthResponse>(
    '/api/auth/register',
    payload,
  );
  return response.data;
}

export async function registerPengajar(
  input: RegisterPengajarInput,
): Promise<AuthResponse> {
  const formData = new FormData();
  formData.append('name', input.name);
  formData.append('email', input.email);
  formData.append('password', input.password);
  formData.append('role', input.role);
  formData.append('ijazah', input.ijazah);
  (input.sertifikat as File[]).forEach((file) => {
    formData.append('sertifikat', file);
  });

  const response = await internalApi.post<AuthResponse>(
    '/api/auth/register',
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  return response.data;
}

/* ------------------------------------------------------------------ */
/* REFRESH                                                            */
/* ------------------------------------------------------------------ */
export interface TokenPairResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export async function refresh(): Promise<TokenPairResponse> {
  const response = await internalApi.post<TokenPairResponse>('/api/auth/refresh');
  return response.data;
}

/* ------------------------------------------------------------------ */
/* LOGOUT                                                             */
/* ------------------------------------------------------------------ */
export async function logout(): Promise<void> {
  await internalApi.post('/api/auth/logout');
}

/* ------------------------------------------------------------------ */
/* ME                                                                 */
/* ------------------------------------------------------------------ */
export async function me(): Promise<CurrentUserResult> {
  // Di server (Server Component/layout) URL relatif tidak bisa dipakai axios,
  // jadi panggil backend langsung memakai access token dari cookie.
  if (typeof window === 'undefined') {
    return meOnServer();
  }

  const response = await internalApi.get<AuthSessionData>('/api/auth/me');
  return parseCurrentUser(response.data);
}

async function meOnServer(): Promise<CurrentUserResult> {
  const { cookies } = await import('next/headers');
  const cookieStore = await cookies();
  const accessToken = cookieStore.get('accessToken')?.value;

  if (!accessToken) {
    throw new Error('UNAUTHENTICATED');
  }

  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
  const response = await fetch(`${apiUrl}/auth/me`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error('UNAUTHENTICATED');
  }

  const data = (await response.json()) as AuthSessionData;
  return parseCurrentUser(data);
}

/* ------------------------------------------------------------------ */
/* Error helper                                                       */
/* ------------------------------------------------------------------ */
export function extractErrorCode(error: unknown): string | null {
  if (error && typeof error === 'object' && 'response' in error) {
    const response = (error as { response?: { data?: unknown } }).response;
    const data = response?.data as RegisterErrorResponse | undefined;
    return data?.code ?? null;
  }
  return null;
}
