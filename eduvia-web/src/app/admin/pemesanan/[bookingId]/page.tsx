'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { BOOKING_STATUS_LABELS, type BookingDetail } from '@/lib/validations';
import { getBooking } from '@/services/booking.service';
import { extractError, formatDateTime, formatRupiah, statusVariant } from '@/lib/booking-format';
import { Badge } from '@/components/ui/badge';
import { ROUTES } from '@/lib/routes';

export default function AdminPemesananDetailPage() {
  const params = useParams<{ bookingId: string }>();
  const id = params?.bookingId ?? '';

  const [booking, setBooking] = useState<BookingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getBooking(id);
      setBooking(res.data);
    } catch (err: unknown) {
      setError(extractError(err, 'Gagal memuat detail pemesanan'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return <div className="p-6 text-sm text-ink-soft">Memuat detail pemesanan...</div>;
  }

  if (error || !booking) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <div className="border border-dashed border-hairline rounded-lg p-8 text-center">
          <p className="text-sm text-ink-soft mb-4">{error ?? 'Pemesanan tidak ditemukan.'}</p>
          <Link href={ROUTES.admin.pemesanan} className="inline-block px-5 py-2.5 bg-primary text-on-primary rounded-full text-sm font-medium hover:bg-primary-deep transition-colors">
            Kembali ke daftar
          </Link>
        </div>
      </div>
    );
  }

  const teacher = 'teacher' in booking ? booking.teacher : null;
  const seeker = 'seeker' in booking ? booking.seeker : null;

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="mb-6">
        <Link href={ROUTES.admin.pemesanan} className="text-sm text-primary hover:underline">← Kembali ke daftar</Link>
        <div className="flex flex-wrap items-center gap-3 mt-3">
          <h1 className="text-[28px] font-semibold text-ink-deep">Detail Pemesanan</h1>
          <Badge label={BOOKING_STATUS_LABELS[booking.status]} variant={statusVariant(booking.status)} />
        </div>
      </div>

      <section className="border border-hairline rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-hairline bg-surface-soft">
          <h2 className="text-lg font-semibold text-ink-deep">{teacher ? teacher.name : 'Sesi Pembelajaran'}</h2>
          {seeker && <p className="text-sm text-ink-soft">Pencari: {seeker.name}</p>}
        </div>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-5 text-sm">
          <div><dt className="text-ink-soft">Mata Pelajaran</dt><dd className="text-ink font-medium">{booking.subject.name}</dd></div>
          <div><dt className="text-ink-soft">Jenjang</dt><dd className="text-ink font-medium">{booking.jenjang}</dd></div>
          <div><dt className="text-ink-soft">Waktu Mulai</dt><dd className="text-ink font-medium">{formatDateTime(booking.startAt)}</dd></div>
          <div><dt className="text-ink-soft">Durasi</dt><dd className="text-ink font-medium">{booking.durationHours} jam</dd></div>
          <div><dt className="text-ink-soft">Total Estimasi</dt><dd className="text-ink font-semibold">{formatRupiah(booking.totalPrice)}</dd></div>
          <div><dt className="text-ink-soft">Dibuat</dt><dd className="text-ink font-medium">{formatDateTime(booking.createdAt)}</dd></div>
          {booking.location?.addressNote && (
            <div className="sm:col-span-2"><dt className="text-ink-soft">Catatan Alamat</dt><dd className="text-ink">{booking.location.addressNote}</dd></div>
          )}
          {booking.rejectionReason && (
            <div className="sm:col-span-2"><dt className="text-ink-soft">Alasan Penolakan</dt><dd className="text-ink">{booking.rejectionReason}</dd></div>
          )}
        </dl>
      </section>
    </div>
  );
}