import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

async function getAccessToken(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get('accessToken')?.value;
}

function unauthenticated(): Response {
  return NextResponse.json(
    { code: 'UNAUTHENTICATED', message: 'Token autentikasi diperlukan' },
    { status: 401 },
  );
}

export async function GET(): Promise<Response> {
  const accessToken = await getAccessToken();
  if (!accessToken) return unauthenticated();

  const apiRes = await fetch(`${API_URL}/teachers/me/profile`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: 'no-store',
  });

  const data = await apiRes.json();
  return NextResponse.json(data, { status: apiRes.status });
}

export async function PATCH(req: Request): Promise<Response> {
  const accessToken = await getAccessToken();
  if (!accessToken) return unauthenticated();

  const body = await req.json();

  const apiRes = await fetch(`${API_URL}/teachers/me/profile`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(body),
  });

  const data = await apiRes.json();
  return NextResponse.json(data, { status: apiRes.status });
}

export async function PUT(req: Request): Promise<Response> {
  const accessToken = await getAccessToken();
  if (!accessToken) return unauthenticated();

  const body = await req.json();

  const apiRes = await fetch(`${API_URL}/teachers/me/profile`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(body),
  });

  const data = await apiRes.json();
  return NextResponse.json(data, { status: apiRes.status });
}
