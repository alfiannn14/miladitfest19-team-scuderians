import { proxy } from '@/lib/server-api';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ teacherId: string }> },
): Promise<Response> {
  const { teacherId } = await params;
  const url = new URL(req.url);
  const date = url.searchParams.get('date') ?? '';
  return proxy(
    `/teachers/${teacherId}/availability?date=${encodeURIComponent(date)}`,
    { method: 'GET' },
  );
}