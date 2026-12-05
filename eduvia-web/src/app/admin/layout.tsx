import { redirect } from 'next/navigation';
import { me } from '@/services/auth.service';

/* ------------------------------------------------------------------ */
/* LAYOUT HALAMAN ADMIN                                               */
/* Melindungi semua route di bawah /admin                             */
/* Hanya user dengan role ADMIN yang boleh mengakses.                 */
/* ------------------------------------------------------------------ */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let session;
  try {
    session = await me();
  } catch {
    redirect('/login');
  }

  if (!session || !session.user || session.user.role !== 'ADMIN') {
    redirect('/login');
  }

  return <>{children}</>;
}
