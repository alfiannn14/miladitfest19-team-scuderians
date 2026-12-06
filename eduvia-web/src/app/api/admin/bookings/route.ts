import { proxy } from '@/lib/server-api';

export async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const query = url.searchParams.toString();
  return proxy(`/admin/bookings${query ? `?${query}` : ''}`, { method: 'GET' });
}