'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { listSubmissions } from '@/services/verification.service';
import { listAllBookings } from '@/services/admin.service';
import { ROUTES } from '@/lib/routes';
import { formatDateIndonesia } from '@/services/verification.service';
import Skeleton from '@/components/ui/skeleton';

function todayJakarta(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
}

function extractError(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const message = (err as { response?: { data?: { message?: string } } }).response?.data?.message;
    if (message) return message;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export default function AdminDashboardPage() {
  const [pendingCount, setPendingCount] = useState<number | null>(null);
  const [oldest, setOldest] = useState<string | null>(null);
  const [todayCount, setTodayCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [subs, bookings] = await Promise.all([
        listSubmissions({ status: 'MENUNGGU_PENINJAUAN', sort: 'submittedAt:asc', page: '1', limit: '1' }),
        listAllBookings({ date: todayJakarta(), limit: '1' }),
      ]);
      setPendingCount(subs.meta.total);
      setOldest(subs.data[0]?.submittedAt ?? null);
      setTodayCount(bookings.meta.total);
    } catch (err: unknown) {
      setError(extractError(err, 'Gagal memuat dashboard admin'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-4">
        <Skeleton className="h-8 w-56" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="p-6 bg-critical-bg border border-critical rounded-lg">
          <p className="text-critical">{error}</p>
          <button type="button" onClick={() => void load()} className="mt-3 px-3 py-1.5 bg-surface border border-critical rounded-md text-sm font-medium text-critical hover:bg-critical-bg">
            Coba lagi
          </button>
        </div>
      </div>
    );
  }

  const cards = [
    {
      label: 'Menunggu Verifikasi',
      value: pendingCount ?? 0,
      hint: oldest ? `Terlama: ${formatDateIndonesia(oldest)}` : 'Tidak ada antrean',
      href: ROUTES.admin.verifikasi,
      accent: true,
    },
    {
      label: 'Pengajar Aktif',
      value: '—',
      hint: 'Belum tersedia dari API',
      href: null,
      accent: false,
    },
    {
      label: 'Pemesanan Hari Ini',
      value: todayCount ?? 0,
      hint: todayJakarta(),
      href: `${ROUTES.admin.pemesanan}?date=${todayJakarta()}`,
      accent: false,
    },
    {
      label: 'Total Akun',
      value: '—',
      hint: 'Kelola di menu Akun',
      href: ROUTES.admin.akun,
      accent: false,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-[28px] font-semibold text-ink-deep">Dashboard Admin</h1>
        <p className="text-ink-soft mt-1">Ringkasan aktivitas platform EduVia.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => {
          const inner = (
            <div
              className={`h-full border rounded-lg p-5 transition-colors ${
                card.accent
                  ? 'border-primary bg-primary-soft'
                  : 'border-hairline bg-surface hover:bg-surface-soft'
              }`}
            >
              <p className="text-sm text-ink-soft">{card.label}</p>
              <p className="text-3xl font-semibold text-ink-deep mt-2">{card.value}</p>
              <p className="text-xs text-ink-soft mt-2">{card.hint}</p>
            </div>
          );
          return card.href ? (
            <Link key={card.label} href={card.href} className="block">
              {inner}
            </Link>
          ) : (
            <div key={card.label}>{inner}</div>
          );
        })}
      </div>
    </div>
  );
}