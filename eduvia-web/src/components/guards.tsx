'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { hasSearchContext } from '@/lib/search-context';
import { ROUTES } from '@/lib/routes';

/**
 * Guard sisi klien untuk `RequireSearchContext`.
 * Mengalihkan ke /cari bila jenjang, mapel, dan koordinat belum ada di state sesi.
 */
export function SearchContextGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [ok, setOk] = useState(true);

  useEffect(() => {
    const valid = hasSearchContext();
    setOk(valid);
    setReady(true);
    if (!valid) {
      router.replace(ROUTES.pencari.cari);
    }
  }, [router]);

  if (!ready) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-10 text-sm text-ink-soft">
        Memuat...
      </main>
    );
  }

  if (!ok) return null;

  return <>{children}</>;
}