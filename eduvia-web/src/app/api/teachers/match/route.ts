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

export async function POST(req: Request): Promise<Response> {
  const accessToken = await getAccessToken();
  if (!accessToken) return unauthenticated();

  const body = await req.json();

  const apiRes = await fetch(`${API_URL}/teachers/match`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(body),
  });

  const data = await apiRes.json();
  return NextResponse.json(data, { status: apiRes.status });
}
