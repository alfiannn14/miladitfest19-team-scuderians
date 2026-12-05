import { NextResponse } from 'next/server';
import { setAuthCookies } from '@/lib/auth';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

export async function POST(req: Request): Promise<Response> {
  const contentType = req.headers.get('content-type') ?? '';

  let apiRes: Response;

  if (contentType.includes('multipart/form-data')) {
    const formData = await req.formData();
    apiRes = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      body: formData,
    });
  } else {
    const body = await req.json();
    apiRes = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  }

  const data = await apiRes.json();

  if (!apiRes.ok) {
    return NextResponse.json(data, { status: apiRes.status });
  }

  const { accessToken, refreshToken, ...userData } = data.data;

  const response = NextResponse.json({ data: userData });
  setAuthCookies(response, accessToken, refreshToken);
  return response;
}
