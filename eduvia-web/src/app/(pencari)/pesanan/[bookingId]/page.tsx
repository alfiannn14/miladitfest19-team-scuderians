'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

import { BOOKING_STATUS_LABELS, type BookingDetail } from '@/lib/validations';
import {
  BOOKING_ERROR_MESSAGES,
  extractCode,
  extractError,
  formatDateTime,
  formatRupiah,
  statusVariant,
} from '@/lib/booking-format';
import { cancelBooking, getBooking } from '@/services/booking.service';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert } from '@/components/alert';
import { ROUTES } from '@/lib/routes';

export default function DetailPesananPage() {
  const params = useParams<{ bookingId: string }>();
  const id = params?.bookingId ?? '';

  const [booking, setBooking] = useState<BookingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await getBooking(id);
      setBooking(response.data);
      setError(null);
    } catch (err: unknown) {
      setError(extractError(err, 'Gagal memuat detail pemesanan'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (booking?.status !== 'MENUNGGU_KONFIRMASI') return;
    const timer = setInterval(() => {
      void load();
    }, 30_000);
    return () => clearInterval(timer);
  }, [booking?.status, load]);

  async function handleCancel() {
    setError(null);
    setCancelling(true);
    try {
      const response = await cancelBooking(id);
      setBooking(response.data);
    } catch (err: unknown) {
      const code = extractCode(err);
      setError((code && BOOKING_ERROR_MESSAGES[code]) || extractError(err, 'Gagal membatalkan pemesanan'));
    } finally {
      setCancelling(false);
    }
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-10">
        <Skeleton className="h-4 w-32" />
        <Card className="mt-6 p-6">
          <Skeleton className="h-6 w-48" />
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        </Card>
      </main>
    );
  }

  if (error && !booking) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-10">
        <Alert type="error" message={error} />
      </main>
    );
  }

  if (!booking) return null;

  const teacher = 'teacher' in booking ? booking.teacher : null;

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 md:py-10">
      <div className="mb-6">
        <Link
          href={ROUTES.pencari.pesanan()}
          className="text-sm font-medium text-primary hover:underline"
        >
          ← Kembali ke daftar
        </Link>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight text-ink-deep md:text-3xl">
            Detail Pemesanan
          </h1>
          <Badge
            label={BOOKING_STATUS_LABELS[booking.status]}
            variant={statusVariant(booking.status)}
          />
        </div>
      </div>

      {error && (
        <div className="mb-4">
          <Alert type="error" message={error} />
        </div>
      )}

      <Card className="overflow-hidden">
        <div className="border-b border-hairline bg-surface-soft px-5 py-4">
          <h2 className="text-lg font-semibold text-ink-deep">
            {teacher ? teacher.name : 'Sesi Pembelajaran'}
          </h2>
          {teacher?.areaLabel && (
            <p className="text-sm text-steel">{teacher.areaLabel}</p>
          )}
        </div>

        <dl className="grid grid-cols-1 gap-x-6 gap-y-5 p-5 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-steel">Mata Pelajaran</dt>
            <dd className="mt-0.5 font-medium text-ink">{booking.subject.name}</dd>
          </div>
          <div>
            <dt className="text-steel">Jenjang</dt>
            <dd className="mt-0.5 font-medium text-ink">{booking.jenjang}</dd>
          </div>
          <div>
            <dt className="text-steel">Waktu Mulai</dt>
            <dd className="mt-0.5 font-medium text-ink">
              {formatDateTime(booking.startAt)}
            </dd>
          </div>
          <div>
            <dt className="text-steel">Durasi</dt>
            <dd className="mt-0.5 font-medium text-ink">
              {booking.durationHours} jam
            </dd>
          </div>
          <div>
            <dt className="text-steel">Tarif per Jam</dt>
            <dd className="mt-0.5 font-medium text-ink">
              {formatRupiah(booking.hourlyRateSnapshot)}
            </dd>
          </div>
          <div>
            <dt className="text-steel">Total Estimasi</dt>
            <dd className="mt-0.5 font-bold text-ink-deep">
              {formatRupiah(booking.totalPrice)}
            </dd>
          </div>
          <div>
            <dt className="text-steel">Jarak</dt>
            <dd className="mt-0.5 font-medium text-ink">
              {booking.distanceKm !== null ? `${booking.distanceKm} km` : '-'}
            </dd>
          </div>
          <div>
            <dt className="text-steel">Dibuat</dt>
            <dd className="mt-0.5 font-medium text-ink">
              {formatDateTime(booking.createdAt)}
            </dd>
          </div>
          {booking.location?.addressNote && (
            <div className="sm:col-span-2">
              <dt className="text-steel">Catatan Alamat</dt>
              <dd className="mt-0.5 text-ink">{booking.location.addressNote}</dd>
            </div>
          )}
          {booking.rejectionReason && (
            <div className="sm:col-span-2">
              <dt className="text-steel">Alasan Penolakan</dt>
              <dd className="mt-0.5 text-ink">{booking.rejectionReason}</dd>
            </div>
          )}
        </dl>

        {booking.status === 'MENUNGGU_KONFIRMASI' && (
          <div className="flex justify-end border-t border-hairline px-5 py-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => void handleCancel()}
              disabled={cancelling}
              loading={cancelling}
              className="border-critical text-critical hover:bg-critical-bg hover:border-critical"
            >
              {cancelling ? 'Membatalkan...' : 'Batalkan Pemesanan'}
            </Button>
          </div>
        )}
      </Card>
    </main>
  );
}