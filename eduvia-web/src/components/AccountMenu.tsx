'use client';

import Link from 'next/link';
import { useSession } from '@/lib/session';
import { ROUTES, homeForRole } from '@/lib/routes';

export function AccountMenu() {
  const { user, logout, loading } = useSession();

  if (loading || !user) {
    return (
      <div className="flex items-center gap-4">
        <Link href={ROUTES.masuk} className="text-sm font-medium text-ink hover:text-primary transition-colors">
          Masuk
        </Link>
        <Link
          href={ROUTES.daftar}
          className="text-sm font-medium text-white bg-primary hover:bg-primary-deep px-4 py-2 rounded-full transition-colors"
        >
          Daftar
        </Link>
      </div>
    );
  }

  const role = user.user.role;
  const name = user.user.name;
  const initial = name?.charAt(0).toUpperCase() ?? '?';

  return (
    <div className="flex items-center gap-4">
      <Link
        href={homeForRole(role)}
        className="text-sm font-medium text-ink hover:text-primary transition-colors"
      >
        {role === 'ADMIN' ? 'Dashboard' : role === 'PENGAJAR' ? 'Dashboard' : 'Cari Pengajar'}
      </Link>
      <div className="flex items-center gap-3">
        <span className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-semibold">
          {initial}
        </span>
        <span className="text-sm font-medium text-ink-deep">{name}</span>
        <button
          onClick={logout}
          className="text-sm font-medium text-steel hover:text-ink transition-colors"
        >
          Keluar
        </button>
      </div>
    </div>
  );
}