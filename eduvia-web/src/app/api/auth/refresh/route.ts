import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { setAuthCookies, clearAuthCookies } from '@/lib/auth';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

export async function POST(req: Request): Promise<Response> {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get('refreshToken')?.value;

  if (!refreshToken) {
    const response = NextResponse.json(
      { code: 'INVALID_TOKEN', message: 'Refresh token tidak ditemukan' },
      { status: 401 },
    );
    clearAuthCookies(response);
    return response;
  }

  const apiRes = await fetch(`${API_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });

  const data = await apiRes.json();

  if (!apiRes.ok) {
    const response = NextResponse.json(data, { status: apiRes.status });
    clearAuthCookies(response);
    return response;
  }

  const { accessToken, refreshToken: newRefreshToken } = data;

  const response = NextResponse.json(data);
  setAuthCookies(response, accessToken, newRefreshToken);
  return response;
}
