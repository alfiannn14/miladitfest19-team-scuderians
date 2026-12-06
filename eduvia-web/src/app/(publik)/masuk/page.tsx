import { redirect } from 'next/navigation';
import { me } from '@/services/auth.service';
import { homeForRole, sanitizeNext } from '@/lib/routes';
import { MasukForm } from './masuk-form';

export const metadata = {
  title: 'Masuk | EduVia',
  description: 'Masuk ke akun EduVia',
};

export default async function MasukPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const safeNext = sanitizeNext(next ?? null);

  try {
    const session = await me();
    if (session?.user) {
      redirect(safeNext ?? homeForRole(session.user.role));
    }
  } catch {
    // belum masuk, lanjutkan
  }

  return <MasukForm next={safeNext} />;
}