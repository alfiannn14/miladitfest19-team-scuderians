import Link from 'next/link';
import { redirect } from 'next/navigation';
import { me } from '@/services/auth.service';
import { TeacherNav } from '@/components/teacher/TeacherNav';
import { VerificationBanner } from '@/components/VerificationBanner';
import { AccountMenu } from '@/components/AccountMenu';
import { Logo } from '@/components/ui/logo';

export default async function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let session;
  try {
    session = await me();
  } catch {
    redirect(`/masuk?next=${encodeURIComponent('/pengajar')}`);
  }

  if (!session || !session.user) {
    redirect('/masuk');
  }
  if (session.user.role !== 'PENGAJAR') {
    redirect('/tidak-diizinkan');
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <nav className="sticky top-0 z-40 border-b border-hairline bg-canvas/95 backdrop-blur">
        <div className="max-w-[1280px] mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-xl font-bold text-ink-deep tracking-tight">
            <Logo />
          </Link>
          <AccountMenu />
        </div>
      </nav>

      <VerificationBanner />
      <TeacherNav />
      {children}
    </div>
  );
}