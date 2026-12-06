import { proxy } from '@/lib/server-api';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ teacherId: string }> },
): Promise<Response> {
  const { teacherId } = await params;
  const url = new URL(req.url);
  const query = url.searchParams.toString();
  return proxy(
    `/teachers/${teacherId}${query ? `?${query}` : ''}`,
    { method: 'GET' },
  );
}