import { proxy, readJsonBody } from '@/lib/server-api';

export async function PUT(req: Request): Promise<Response> {
  const body = await readJsonBody(req);
  return proxy('/teachers/me/service-area', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}