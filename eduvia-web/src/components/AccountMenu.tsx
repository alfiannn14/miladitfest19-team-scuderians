'use client';

import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/session';
import Link from 'next/link';

export function AccountMenu() {
  const { user, logout } = useSession();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  if (!user?.user) {
    return (
      <div className="flex items-center gap-3">
        <Link href="/login" className="text-sm font-medium text-ink hover:text-primary">
          Masuk
        </Link>
        <Link
          href="/register"
          className="px-5 py-2.5 bg-primary text-on-primary rounded-full text-sm font-medium hover:bg-primary-deep transition-colors"
        >
          Daftar
        </Link>
      </div>
    );
  }

  const isPengajar = user.user.role === 'PENGAJAR';

  return (
    <div className="flex items-center gap-3">
      <div className="hidden md:flex items-center gap-6 text-sm font-medium">
        <Link href="/profile" className="text-ink hover:text-primary">
          Profil
        </Link>
        {isPengajar && (
          <Link href="/akun/verifikasi" className="text-primary hover:text-primary-deep">
            Status verifikasi
          </Link>
        )}
      </div>
      <button onClick={handleLogout} className="text-sm font-medium text-ink hover:text-primary">
        Keluar
      </button>
    </div>
  );
}
