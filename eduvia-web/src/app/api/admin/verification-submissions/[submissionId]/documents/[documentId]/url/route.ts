import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ submissionId: string; documentId: string }> },
): Promise<Response> {
  const { submissionId, documentId } = await params;
  const cookieStore = await cookies();
  const accessToken = cookieStore.get('accessToken')?.value;

  if (!accessToken) {
    return NextResponse.json(
      { code: 'UNAUTHENTICATED', message: 'Token autentikasi diperlukan' },
      { status: 401 },
    );
  }

  const apiRes = await fetch(
    `${API_URL}/admin/verification-submissions/${submissionId}/documents/${documentId}/url`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );

  const data = await apiRes.json();
  return NextResponse.json(data, { status: apiRes.status });
}

export async function POST(): Promise<Response> {
  return NextResponse.json(
    { code: 'METHOD_NOT_ALLOWED', message: 'Method tidak diizinkan' },
    { status: 405 },
  );
}
