import { proxy } from '@/lib/server-api';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  return proxy(`/teachers/me/verification-submissions/${id}`, { method: 'GET' });
}