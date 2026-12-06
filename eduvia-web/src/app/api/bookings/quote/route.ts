import { proxy, readJsonBody } from '@/lib/server-api';

export async function POST(req: Request): Promise<Response> {
  const body = await readJsonBody(req);
  return proxy('/bookings/quote', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}