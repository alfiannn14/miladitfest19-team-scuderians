import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

export async function getAccessToken(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get('accessToken')?.value;
}

export function unauthenticated(): Response {
  return NextResponse.json(
    { code: 'UNAUTHENTICATED', message: 'Token autentikasi diperlukan' },
    { status: 401 },
  );
}

/**
 * Proxy server-side ke backend EduVia dengan access token dari cookie.
 * Meneruskan status & body apa adanya agar kontrak error tetap konsisten.
 */
export async function proxy(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const accessToken = await getAccessToken();
  if (!accessToken) return unauthenticated();

  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${accessToken}`);

  const apiRes = await fetch(`${API_URL}${path}`, {
    ...init,
    headers,
    cache: 'no-store',
  });

  const data = await apiRes.json();
  return NextResponse.json(data, { status: apiRes.status });
}

export async function readJsonBody(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return {};
  }
}