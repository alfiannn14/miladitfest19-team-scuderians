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
import { listTeacherBookings } from '@/services/booking.service';
import { Badge } from '@/components/ui/badge';
import { ROUTES } from '@/lib/routes';

const TAB_LABELS: Record<BookingTab, string> = {
  aktif: 'Permintaan Aktif',
  riwayat: 'Riwayat',
};

export default function PengajarPermintaanPage() {
  const [tab, setTab] = useState<BookingTab>('aktif');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<BookingDetail[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await listTeacherBookings({ tab, page: String(page), limit: '10' });
      setData(response.data);
      setTotal(response.meta.total);
      setError(null);
    } catch (err: unknown) {
      setError(extractError(err, 'Gagal memuat permintaan booking'));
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
    const timer = setInterval(() => void load(), 30_000);
    return () => clearInterval(timer);
  }, [tab, load]);

  const totalPages = Math.max(1, Math.ceil(total / 10));

  return (
    <main className="max-w-4xl mx-auto px-4 py-10">
      <div className="mb-6">
        <h1 className="text-[32px] font-semibold text-ink-deep">Permintaan</h1>
        <p className="text-ink-soft mt-1">
          Tinjau permintaan pemesanan, terima atau tolak, dan tandai sesi selesai.
        </p>
      </div>

      <div className="flex gap-2 mb-5">
        {(Object.keys(TAB_LABELS) as BookingTab[]).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => {
              setTab(value);
              setPage(1);
            }}
            className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
              tab === value
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface text-ink border-hairline hover:bg-surface-soft'
            }`}
          >
            {TAB_LABELS[value]}
          </button>
        ))}
      </div>

      {loading && (
        <div className="border border-dashed border-hairline rounded-lg p-8 text-center text-sm text-ink-soft">
          Memuat permintaan...
        </div>
      )}

      {!loading && error && (
        <div className="border border-critical bg-critical-bg text-critical rounded-lg p-6 text-sm">
          {error}{' '}
          <button type="button" onClick={() => void load()} className="font-medium underline">
            Coba lagi
          </button>
        </div>
      )}

      {!loading && !error && data.length === 0 && (
        <div className="border border-dashed border-hairline rounded-lg p-8 text-center text-sm text-ink-soft">
          Belum ada permintaan pada tab ini.
        </div>
      )}

      {!loading && !error && data.length > 0 && (
        <ul className="space-y-3">
          {data.map((item) => (
            <li key={item.id}>
              <Link
                href={ROUTES.pengajar.detailPermintaan(item.id)}
                className="block border border-hairline rounded-lg p-5 hover:bg-surface-soft transition-colors"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-semibold text-ink-deep">
                        {'seeker' in item ? item.seeker.name : 'Pemesanan'}
                      </h2>
                      <Badge label={BOOKING_STATUS_LABELS[item.status]} variant={statusVariant(item.status)} />
                    </div>
                    <p className="text-sm text-ink-soft mt-1">
                      {item.subject.name} · {item.jenjang} · {formatDateTime(item.startAt)} ·{' '}
                      {item.durationHours} jam
                      {item.distanceKm !== null ? ` · ${item.distanceKm} km` : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-ink-deep">{formatRupiah(item.totalPrice)}</p>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {!loading && !error && totalPages > 1 && (
        <div className="flex items-center justify-between mt-6">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="px-3 py-1.5 border border-hairline rounded-md text-sm font-medium text-ink hover:bg-surface-soft disabled:opacity-50"
          >
            Sebelumnya
          </button>
          <span className="text-sm text-ink-soft">Halaman {page} / {totalPages}</span>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            className="px-3 py-1.5 border border-hairline rounded-md text-sm font-medium text-ink hover:bg-surface-soft disabled:opacity-50"
          >
            Berikutnya
          </button>
        </div>
      )}
    </main>
  );
}