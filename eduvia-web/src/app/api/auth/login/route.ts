import { NextResponse } from 'next/server';
import { setAuthCookies } from '@/lib/auth';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

export async function POST(req: Request): Promise<Response> {
  const { email, password } = await req.json();

  const apiRes = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  const data = await apiRes.json();

  if (!apiRes.ok) {
    return NextResponse.json(data, { status: apiRes.status });
  }

  // Ambil token dari response API, sisanya adalah data user
  const { accessToken, refreshToken, ...userData } = data.data;

  const response = NextResponse.json({ data: userData });
  setAuthCookies(response, accessToken, refreshToken);
  return response;
}
