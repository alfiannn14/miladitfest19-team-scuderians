import { proxy } from '@/lib/server-api';

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  return proxy(`/bookings/${id}/complete`, { method: 'POST' });
}