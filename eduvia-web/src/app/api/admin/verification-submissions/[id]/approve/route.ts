import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  const cookieStore = await cookies();
  const accessToken = cookieStore.get('accessToken')?.value;

  if (!accessToken) {
    return NextResponse.json(
      { code: 'UNAUTHENTICATED', message: 'Token autentikasi diperlukan' },
      { status: 401 },
    );
  }

  const body = await req.json();

  const apiRes = await fetch(`${API_URL}/admin/verification-submissions/${id}/approve`, {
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

export async function GET(): Promise<Response> {
  return NextResponse.json(
    { code: 'METHOD_NOT_ALLOWED', message: 'Method tidak diizinkan' },
    { status: 405 },
  );
}
