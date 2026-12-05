import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

export async function POST(req: Request): Promise<Response> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get('accessToken')?.value;

  if (!accessToken) {
    return NextResponse.json(
      { code: 'UNAUTHENTICATED', message: 'Token autentikasi diperlukan' },
      { status: 401 },
    );
  }

  const formData = await req.formData();

  const apiRes = await fetch(`${API_URL}/teacher/verification-submissions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      // Biarkan axios/fetch menetapkan Content-Type dengan boundary untuk FormData
    },
    body: formData,
  });

  const data = await apiRes.json();
  return NextResponse.json(data, { status: apiRes.status });
}
