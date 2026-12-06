import { NextResponse } from 'next/server';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

export async function GET(): Promise<Response> {
  const apiRes = await fetch(`${API_URL}/subjects`, {
    method: 'GET',
    cache: 'no-store',
  });

  const data = await apiRes.json();
  return NextResponse.json(data, { status: apiRes.status });
}
