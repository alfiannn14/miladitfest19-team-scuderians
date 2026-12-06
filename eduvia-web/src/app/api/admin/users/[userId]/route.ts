import { proxy, readJsonBody } from '@/lib/server-api';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ userId: string }> },
): Promise<Response> {
  const { userId } = await params;
  const body = await readJsonBody(req);
  return proxy(`/admin/users/${userId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}