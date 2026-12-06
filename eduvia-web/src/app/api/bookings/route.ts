import { proxy, readJsonBody } from '@/lib/server-api';

export async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const query = url.searchParams.toString();
  return proxy(`/bookings${query ? `?${query}` : ''}`, { method: 'GET' });
}

export async function POST(req: Request): Promise<Response> {
  const body = await readJsonBody(req);
  return proxy('/bookings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}