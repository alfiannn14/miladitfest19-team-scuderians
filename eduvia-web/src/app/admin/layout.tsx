import Link from 'next/link';
import { redirect } from 'next/navigation';
import { me } from '@/services/auth.service';
import { AdminNav } from '@/components/admin/AdminNav';
import { AccountMenu } from '@/components/AccountMenu';
import { Logo } from '@/components/ui/logo';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let session;
  try {
    session = await me();
  } catch {
    redirect(`/masuk?next=${encodeURIComponent('/admin')}`);
  }

  if (!session || !session.user) {
    redirect('/masuk');
  }
  if (session.user.role !== 'ADMIN') {
    redirect('/tidak-diizinkan');
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <nav className="sticky top-0 z-40 border-b border-hairline bg-canvas/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
          <Link
            href="/"
            className="flex items-center gap-2 text-lg font-bold tracking-tight text-ink-deep"
          >
            <Logo />
            <span className="rounded-full bg-surface-soft px-2 py-0.5 text-xs font-semibold text-steel">
              Admin
            </span>
          </Link>
          <AccountMenu />
        </div>
      </nav>

      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 lg:flex-row">
        <AdminNav />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}