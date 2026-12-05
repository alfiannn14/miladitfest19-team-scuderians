import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

export async function GET(req: Request): Promise<Response> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get('accessToken')?.value;

  if (!accessToken) {
    return NextResponse.json(
      { code: 'UNAUTHENTICATED', message: 'Token autentikasi diperlukan' },
      { status: 401 },
    );
  }

  const { searchParams } = new URL(req.url);
  const params = new URLSearchParams();
  if (searchParams.get('status')) params.set('status', searchParams.get('status')!);
  if (searchParams.get('sort')) params.set('sort', searchParams.get('sort')!);
  if (searchParams.get('page')) params.set('page', searchParams.get('page')!);
  if (searchParams.get('limit')) params.set('limit', searchParams.get('limit')!);

  const apiRes = await fetch(`${API_URL}/admin/verification-submissions?${params.toString()}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  const data = await apiRes.json();
  return NextResponse.json(data, { status: apiRes.status });
}

export async function POST(): Promise<Response> {
  return NextResponse.json(
    { code: 'METHOD_NOT_ALLOWED', message: 'Method tidak diizinkan' },
    { status: 405 },
  );
}
