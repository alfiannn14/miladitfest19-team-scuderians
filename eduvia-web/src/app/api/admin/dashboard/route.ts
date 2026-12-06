import { proxy } from '@/lib/server-api';

export async function GET(): Promise<Response> {
  return proxy('/admin/dashboard', { method: 'GET' });
}