'use client';

import { useCallback, useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { BOOKING_STATUS_LABELS, type AdminBooking } from '@/lib/validations';
import { listAllBookings } from '@/services/admin.service';
import { extractError, formatDateTime, formatRupiah, statusVariant } from '@/lib/booking-format';
import { Badge } from '@/components/ui/badge';
import Skeleton from '@/components/ui/skeleton';
import { ROUTES } from '@/lib/routes';

const STATUS_OPTIONS = ['MENUNGGU_KONFIRMASI', 'DITERIMA', 'DITOLAK', 'SELESAI', 'DIBATALKAN'];

function PemesananInner() {
  const searchParams = useSearchParams();
  const [date, setDate] = useState(searchParams.get('date') ?? '');
  const [status, setStatus] = useState(searchParams.get('status') ?? '');
  const [page, setPage] = useState(Number(searchParams.get('page') ?? '1'));
  const [data, setData] = useState<AdminBooking[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listAllBookings({
        date: date || undefined,
        status: status || undefined,
        page: String(page),
        limit: '10',
      });
      setData(res.data);
      setTotal(res.meta.total);
    } catch (err: unknown) {
      setError(extractError(err, 'Gagal memuat daftar pemesanan'));
      setData([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [date, status, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = Math.max(1, Math.ceil(total / 10));

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-ink-deep">Pantau Pemesanan</h1>
        <p className="text-ink-soft mt-1">Baca saja. Pantau seluruh pemesanan pada platform.</p>
      </div>

      <div className="flex flex-wrap gap-3 items-end mb-6">
        <div>
          <label className="block text-sm font-medium text-ink mb-1">Tanggal</label>
          <input
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-hairline rounded-md text-sm bg-surface focus:ring-2 focus:ring-primary focus:border-primary outline-none"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink mb-1">Status</label>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-hairline rounded-md text-sm bg-surface focus:ring-2 focus:ring-primary focus:border-primary outline-none"
          >
            <option value="">Semua status</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{BOOKING_STATUS_LABELS[s as keyof typeof BOOKING_STATUS_LABELS] ?? s}</option>
            ))}
          </select>
        </div>
        {(date || status) && (
          <button
            type="button"
            onClick={() => {
              setDate('');
              setStatus('');
              setPage(1);
            }}
            className="px-4 py-2 bg-surface border border-hairline rounded-md text-sm font-medium text-ink hover:bg-surface-soft"
          >
            Reset
          </button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : error ? (
        <div className="p-6 bg-critical-bg border border-critical rounded-lg">
          <p className="text-critical">{error}</p>
          <button type="button" onClick={() => void load()} className="mt-3 px-3 py-1.5 bg-surface border border-critical rounded-md text-sm font-medium text-critical hover:bg-critical-bg">
            Coba lagi
          </button>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto border border-hairline rounded-lg shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-soft border-b border-hairline">
                  <th className="px-4 py-3 text-sm font-semibold text-ink">Pengajar</th>
                  <th className="px-4 py-3 text-sm font-semibold text-ink">Pencari</th>
                  <th className="px-4 py-3 text-sm font-semibold text-ink">Mapel</th>
                  <th className="px-4 py-3 text-sm font-semibold text-ink">Waktu</th>
                  <th className="px-4 py-3 text-sm font-semibold text-ink">Status</th>
                  <th className="px-4 py-3 text-sm font-semibold text-ink">Total</th>
                  <th className="px-4 py-3 text-sm font-semibold text-ink text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {data.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-ink-soft">Tidak ada pemesanan.</td>
                  </tr>
                ) : (
                  data.map((item) => (
                    <tr key={item.id} className="hover:bg-surface-soft transition-colors">
                      <td className="px-4 py-3 text-sm text-ink">{item.teacher.name}</td>
                      <td className="px-4 py-3 text-sm text-ink-soft">{item.seeker.name}</td>
                      <td className="px-4 py-3 text-sm text-ink-soft">{item.subject.name} · {item.jenjang}</td>
                      <td className="px-4 py-3 text-sm text-ink-soft">{formatDateTime(item.startAt)}</td>
                      <td className="px-4 py-3">
                        <Badge label={BOOKING_STATUS_LABELS[item.status]} variant={statusVariant(item.status)} />
                      </td>
                      <td className="px-4 py-3 text-sm text-ink">{formatRupiah(item.totalPrice)}</td>
                      <td className="px-4 py-3 text-sm text-right">
                        <Link href={ROUTES.admin.detailPemesanan(item.id)} className="px-3 py-1.5 bg-primary hover:bg-primary-deep text-on-primary rounded-md text-xs font-medium transition-colors">
                          Detail
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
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
        </>
      )}
    </div>
  );
}

export default function AdminPemesananPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-ink-soft">Memuat pemesanan...</div>}>
      <PemesananInner />
    </Suspense>
  );
}