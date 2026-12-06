'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

import {
  BOOKING_STATUS_LABELS,
  type BookingDetailResponse,
  type TeacherBooking,
} from '@/lib/validations';
import {
  BOOKING_ERROR_MESSAGES,
  extractCode,
  extractError,
  formatDateTime,
  formatRupiah,
  statusVariant,
} from '@/lib/booking-format';
import {
  acceptBooking,
  completeBooking,
  getTeacherBooking,
  rejectBooking,
} from '@/services/booking.service';
import { Badge } from '@/components/ui/badge';
import { RouteMap } from '@/components/teacher/RouteMap';
import { ROUTES } from '@/lib/routes';

export default function PengajarPermintaanDetailPage() {
  const params = useParams<{ bookingId: string }>();
  const id = params?.bookingId ?? '';

  const [booking, setBooking] = useState<TeacherBooking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [canComplete, setCanComplete] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await getTeacherBooking(id);
      const data = response.data as TeacherBooking;
      setBooking(data);
      setCanComplete(data.status === 'DITERIMA' && new Date(data.startAt).getTime() <= Date.now());
      setError(null);
    } catch (err: unknown) {
      setError(extractError(err, 'Gagal memuat detail permintaan'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  function runAction(action: () => Promise<BookingDetailResponse>, successMessage: string) {
    setError(null);
    setNotice(null);
    setBusy(true);
    void action()
      .then((response) => {
        setBooking(response.data as TeacherBooking);
        setNotice(successMessage);
      })
      .catch((err: unknown) => {
        const code = extractCode(err);
        setError((code && BOOKING_ERROR_MESSAGES[code]) || extractError(err, 'Aksi gagal diproses'));
      })
      .finally(() => setBusy(false));
  }

  if (loading) {
    return <main className="max-w-2xl mx-auto px-4 py-10 text-sm text-ink-soft">Memuat detail permintaan...</main>;
  }

  if (error && !booking) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-10">
        <div className="border border-critical bg-critical-bg text-critical rounded-lg p-6 text-sm">
          {error}{' '}
          <button type="button" onClick={() => void load()} className="font-medium underline">
            Coba lagi
          </button>
        </div>
      </main>
    );
  }

  if (!booking) return null;

  return (
    <main className="max-w-2xl mx-auto px-4 py-10">
      <div className="mb-6">
        <Link href={ROUTES.pengajar.permintaan()} className="text-sm text-primary hover:underline">
          ← Kembali ke daftar
        </Link>
        <div className="flex flex-wrap items-center gap-3 mt-3">
          <h1 className="text-[28px] font-semibold text-ink-deep">Detail Permintaan</h1>
          <Badge label={BOOKING_STATUS_LABELS[booking.status]} variant={statusVariant(booking.status)} />
        </div>
      </div>

      {notice && (
        <div className="mb-4 px-4 py-3 rounded-md border bg-success-bg border-success text-sm text-success">{notice}</div>
      )}
      {error && (
        <div className="mb-4 px-4 py-3 rounded-md border bg-critical-bg border-critical text-sm text-critical">{error}</div>
      )}

      <section className="border border-hairline rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-hairline bg-surface-soft">
          <h2 className="text-lg font-semibold text-ink-deep">{booking.seeker.name}</h2>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-5 text-sm">
          <div>
            <dt className="text-ink-soft">Mata Pelajaran</dt>
            <dd className="text-ink font-medium">{booking.subject.name}</dd>
          </div>
          <div>
            <dt className="text-ink-soft">Jenjang</dt>
            <dd className="text-ink font-medium">{booking.jenjang}</dd>
          </div>
          <div>
            <dt className="text-ink-soft">Waktu Mulai</dt>
            <dd className="text-ink font-medium">{formatDateTime(booking.startAt)}</dd>
          </div>
          <div>
            <dt className="text-ink-soft">Durasi</dt>
            <dd className="text-ink font-medium">{booking.durationHours} jam</dd>
          </div>
          <div>
            <dt className="text-ink-soft">Total Estimasi</dt>
            <dd className="text-ink font-semibold">{formatRupiah(booking.totalPrice)}</dd>
          </div>
          <div>
            <dt className="text-ink-soft">Dibuat</dt>
            <dd className="text-ink font-medium">{formatDateTime(booking.createdAt)}</dd>
          </div>
          {booking.location && (
            <div className="sm:col-span-2">
              <dt className="text-ink-soft">Lokasi & Catatan Alamat</dt>
              <dd className="text-ink">
                {booking.location.latitude.toFixed(5)}, {booking.location.longitude.toFixed(5)}
                {booking.location.addressNote ? ` — ${booking.location.addressNote}` : ''}
              </dd>
            </div>
          )}
          {booking.rejectionReason && (
            <div className="sm:col-span-2">
              <dt className="text-ink-soft">Alasan Penolakan</dt>
              <dd className="text-ink">{booking.rejectionReason}</dd>
            </div>
          )}
        </dl>

        {(booking.status === 'MENUNGGU_KONFIRMASI' ||
          booking.status === 'DITERIMA') &&
          booking.location &&
          booking.teacherLocation && (
            <div className="px-5 py-4 border-t border-hairline">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-semibold text-ink-deep">
                  Rute ke Rumah Pencari
                </h3>
                {booking.distanceKm !== null && (
                  <span className="text-xs text-ink-soft">
                    {booking.distanceKm} km
                  </span>
                )}
              </div>
              <RouteMap
                origin={booking.teacherLocation}
                destination={booking.location}
                originLabel="Posisi Pengajar"
                destinationLabel="Rumah Pencari"
              />
              {booking.location.addressNote && (
                <p className="mt-2 text-xs text-ink-soft">
                  Catatan alamat: {booking.location.addressNote}
                </p>
              )}
            </div>
          )}

        {booking.status === 'MENUNGGU_KONFIRMASI' && (
          <div className="px-5 py-4 border-t border-hairline">
            {rejecting && (
              <div className="mb-3">
                <label htmlFor="reason" className="block text-sm font-medium text-ink mb-1">
                  Alasan Penolakan (opsional)
                </label>
                <textarea
                  id="reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  maxLength={500}
                  rows={2}
                  className="w-full px-3 py-2 border border-hairline rounded-md text-sm bg-surface focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                />
              </div>
            )}
            <div className="flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={() => runAction(() => rejectBooking(id, { reason }), 'Permintaan berhasil ditolak.')}
                disabled={busy}
                className="px-5 py-2.5 bg-surface border border-critical text-critical rounded-full text-sm font-medium hover:bg-critical-bg transition-colors disabled:opacity-50"
              >
                {rejecting ? 'Konfirmasi Tolak' : 'Tolak'}
              </button>
              {!rejecting && (
                <button
                  type="button"
                  onClick={() => setRejecting(true)}
                  className="px-4 py-2.5 text-sm text-ink-soft hover:text-ink"
                >
                  Tambah alasan
                </button>
              )}
              <button
                type="button"
                onClick={() => runAction(() => acceptBooking(id), 'Permintaan berhasil diterima.')}
                disabled={busy}
                className="px-5 py-2.5 bg-primary text-on-primary rounded-full text-sm font-medium hover:bg-primary-deep transition-colors disabled:opacity-50"
              >
                Terima
              </button>
            </div>
          </div>
        )}

        {booking.status === 'DITERIMA' && (
          <div className="px-5 py-4 border-t border-hairline flex justify-end">
            <button
              type="button"
              onClick={() => runAction(() => completeBooking(id), 'Sesi berhasil diselesaikan.')}
              disabled={busy || !canComplete}
              className="px-5 py-2.5 bg-primary text-on-primary rounded-full text-sm font-medium hover:bg-primary-deep transition-colors disabled:opacity-50"
            >
              Tandai Selesai
            </button>
          </div>
        )}
      </section>
    </main>
  );
}