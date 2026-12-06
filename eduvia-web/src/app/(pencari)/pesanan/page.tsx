'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';

import {
  BOOKING_STATUS_LABELS,
  type BookingDetail,
  type BookingTab,
} from '@/lib/validations';
import {
  extractError,
  formatDateTime,
  formatRupiah,
  statusVariant,
} from '@/lib/booking-format';
import { listBookings } from '@/services/booking.service';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Pagination } from '@/components/pagination';
import { Alert } from '@/components/alert';
import { ROUTES } from '@/lib/routes';

const TAB_LABELS: Record<BookingTab, string> = {
  aktif: 'Aktif',
  riwayat: 'Riwayat',
};

export default function PesananPage() {
  const [tab, setTab] = useState<BookingTab>('aktif');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<BookingDetail[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await listBookings({ tab, page: String(page), limit: '10' });
      setData(response.data);
      setTotal(response.meta.total);
      setError(null);
    } catch (err: unknown) {
      setError(extractError(err, 'Gagal memuat daftar pemesanan'));
      setData([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [tab, page]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (tab !== 'aktif') return;
    const timer = setInterval(() => {
      void load();
    }, 30_000);
    return () => clearInterval(timer);
  }, [tab, load]);

  const totalPages = Math.max(1, Math.ceil(total / 10));

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 md:py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-ink-deep">
            Pesanan Saya
          </h1>
          <p className="mt-1 text-steel">
            Pantau status permintaan dan riwayat sesi pemesanan Anda.
          </p>
        </div>
        <Link
          href={ROUTES.pencari.cari}
          className="inline-flex h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-deep"
        >
          Cari Pengajar
        </Link>
      </div>

      {/* Tabs */}
      <div className="mb-5 inline-flex rounded-lg border border-hairline bg-surface-soft p-1">
        {(Object.keys(TAB_LABELS) as BookingTab[]).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => {
              setTab(value);
              setPage(1);
            }}
            className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
              tab === value
                ? 'bg-surface text-primary shadow-elevation-1'
                : 'text-steel hover:text-ink'
            }`}
          >
            {TAB_LABELS[value]}
          </button>
        ))}
      </div>

      {loading && (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Card key={i} className="p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-4 w-64" />
                </div>
                <Skeleton className="h-6 w-20" />
              </div>
            </Card>
          ))}
        </div>
      )}

      {!loading && error && (
        <Alert type="error" message={error} />
      )}

      {!loading && !error && data.length === 0 && (
        <Card className="p-10 text-center">
          <p className="mb-4 text-sm text-steel">
            Belum ada pemesanan pada tab ini.
          </p>
          <Link
            href={ROUTES.pencari.cari}
            className="inline-flex h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-deep"
          >
            Cari Pengajar
          </Link>
        </Card>
      )}

      {!loading && !error && data.length > 0 && (
        <ul className="space-y-3">
          {data.map((item) => (
            <li key={item.id}>
              <Link
                href={ROUTES.pencari.detailPesanan(item.id)}
                className="block"
              >
                <Card interactive className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-semibold text-ink-deep">
                          {'teacher' in item ? item.teacher.name : 'Sesi Pembelajaran'}
                        </h2>
                        <Badge
                          label={BOOKING_STATUS_LABELS[item.status]}
                          variant={statusVariant(item.status)}
                        />
                      </div>
                      <p className="mt-1 text-sm text-steel">
                        {item.subject.name} · {item.jenjang} · {formatDateTime(item.startAt)} ·{' '}
                        {item.durationHours} jam
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-ink-deep">
                        {formatRupiah(item.totalPrice)}
                      </p>
                      {item.distanceKm !== null && (
                        <p className="text-xs text-steel">{item.distanceKm} km</p>
                      )}
                    </div>
                  </div>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {!loading && !error && totalPages > 1 && (
        <div className="mt-6">
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </div>
      )}
    </main>
  );
}