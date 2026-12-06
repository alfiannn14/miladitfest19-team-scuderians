import { redirect } from 'next/navigation';
import { me } from '@/services/auth.service';
import { Navbar } from '@/components/navbar';
import { ROUTES } from '@/lib/routes';

export default async function SeekerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let session;
  try {
    session = await me();
  } catch {
    redirect(`/masuk?next=${encodeURIComponent('/cari')}`);
  }

  if (!session || !session.user) {
    redirect('/masuk');
  }
  if (session.user.role !== 'PENCARI') {
    redirect('/tidak-diizinkan');
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar />
      <main className="flex-1">{children}</main>
    </div>
  );
}