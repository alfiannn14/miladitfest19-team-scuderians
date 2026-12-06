'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ZodError } from 'zod';

import {
  CreateBookingRequestSchema,
  JENJANG_LABELS,
  type CreateBookingRequest,
} from '@/lib/validations';
import {
  BOOKING_ERROR_MESSAGES,
  extractCode,
  extractError,
  formatRupiah,
  jakartaLocalToIso,
} from '@/lib/booking-format';
import { createBooking, quoteBooking } from '@/services/booking.service';
import { getTeacherAvailability } from '@/services/teacher-detail.service';
import { getSearchContext } from '@/lib/search-context';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Alert } from '@/components/alert';

const fieldClass =
  'w-full rounded-input border border-hairline bg-surface px-3.5 py-2.5 text-sm text-ink transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary';

export function PesanForm() {
  const params = useParams<{ teacherId: string }>();
  const router = useRouter();
  const teacherId = params?.teacherId ?? '';
  const ctx = getSearchContext();

  const [date, setDate] = useState('');
  const [slots, setSlots] = useState<Array<{ startTime: string; endTime: string }>>([]);
  const [startAt, setStartAt] = useState('');
  const [durationHours, setDurationHours] = useState('2');
  const [addressNote, setAddressNote] = useState('');

  const [loadingSlots, setLoadingSlots] = useState(false);
  const [quoting, setQuoting] = useState(false);
  const [quote, setQuote] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!date) return;
    let cancelled = false;
    setLoadingSlots(true);
    setSlots([]);
    setStartAt('');
    getTeacherAvailability(teacherId, date)
      .then((res) => {
        if (!cancelled) setSlots(res.data.slots);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(extractError(err, 'Gagal memuat slot jadwal'));
      })
      .finally(() => {
        if (!cancelled) setLoadingSlots(false);
      });
    return () => {
      cancelled = true;
    };
  }, [date, teacherId]);

  const buildPayload = useCallback((): CreateBookingRequest => {
    if (!ctx) throw new Error('Konteks pencarian tidak tersedia.');
    return CreateBookingRequestSchema.parse({
      teacherId,
      subjectId: ctx.subjectId,
      jenjang: ctx.jenjang,
      startAt: jakartaLocalToIso(startAt),
      durationHours: Number(durationHours),
      latitude: ctx.latitude,
      longitude: ctx.longitude,
      addressNote,
    });
  }, [ctx, teacherId, startAt, durationHours, addressNote]);

  async function handleQuote() {
    setError(null);
    setNotice(null);
    setQuote(null);
    if (!ctx) {
      setError('Konteks pencarian tidak tersedia. Ulangi pencarian.');
      return;
    }
    let payload: CreateBookingRequest;
    try {
      payload = buildPayload();
    } catch (err: unknown) {
      setError(extractError(err, 'Data pemesanan tidak valid'));
      return;
    }
    setQuoting(true);
    try {
      const response = await quoteBooking({
        teacherId: payload.teacherId,
        durationHours: payload.durationHours,
        latitude: payload.latitude,
        longitude: payload.longitude,
      });
      setQuote(response.data.totalPrice);
      setNotice('Estimasi biaya berhasil dihitung.');
    } catch (err: unknown) {
      const code = extractCode(err);
      setError((code && BOOKING_ERROR_MESSAGES[code]) || extractError(err, 'Gagal menghitung estimasi'));
    } finally {
      setQuoting(false);
    }
  }

  async function handleSubmit() {
    setError(null);
    setNotice(null);
    let payload: CreateBookingRequest;
    try {
      payload = buildPayload();
    } catch (err: unknown) {
      setError(extractError(err, 'Data pemesanan tidak valid'));
      return;
    }
    setSubmitting(true);
    try {
      const response = await createBooking(payload);
      router.push(ROUTES.pencari.detailPesanan(response.data.id));
    } catch (err: unknown) {
      if (err instanceof ZodError) {
        setError(err.issues[0]?.message ?? 'Data pemesanan tidak valid');
      } else {
        const code = extractCode(err);
        setError((code && BOOKING_ERROR_MESSAGES[code]) || extractError(err, 'Gagal membuat pemesanan'));
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (!ctx || !teacherId) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-10">
        <Card className="p-8 text-center text-sm text-steel">
          Data pemesanan tidak lengkap. Silakan cari pengajar terlebih dahulu.
        </Card>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 md:py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-ink-deep">
          Pemesanan Sesi
        </h1>
        <p className="mt-2 text-steel">
          Lengkapi jadwal dan lokasi untuk mengirim permintaan pemesanan.
        </p>
      </div>

      {/* Summary */}
      <Card className="mb-6 p-5 md:p-6">
        <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-steel">Mata Pelajaran</dt>
            <dd className="mt-0.5 font-medium text-ink">{ctx.subjectId}</dd>
          </div>
          <div>
            <dt className="text-steel">Jenjang</dt>
            <dd className="mt-0.5 font-medium text-ink">
              {JENJANG_LABELS[ctx.jenjang]}
            </dd>
          </div>
        </dl>
      </Card>

      <Card className="p-5 md:p-6">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label
              htmlFor="pesan-date"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Tanggal
            </label>
            <input
              id="pesan-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={fieldClass}
            />
          </div>
          <div>
            <label
              htmlFor="pesan-duration"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Durasi (jam)
            </label>
            <input
              id="pesan-duration"
              type="number"
              min={1}
              max={4}
              value={durationHours}
              onChange={(e) => {
                setDurationHours(e.target.value);
                setQuote(null);
              }}
              className={fieldClass}
            />
          </div>
        </div>

        <div className="mt-5">
          <label
            htmlFor="pesan-slot"
            className="mb-1.5 block text-sm font-medium text-ink"
          >
            Jam Mulai
          </label>
          {loadingSlots ? (
            <p className="text-sm text-steel">Memuat slot...</p>
          ) : slots.length === 0 ? (
            <p className="text-sm text-steel">
              {date ? 'Tidak ada slot pada tanggal ini.' : 'Pilih tanggal terlebih dahulu.'}
            </p>
          ) : (
            <select
              id="pesan-slot"
              value={startAt}
              onChange={(e) => {
                setStartAt(e.target.value);
                setQuote(null);
              }}
              className={fieldClass}
            >
              <option value="">Pilih jam mulai</option>
              {slots.map((slot) => (
                <option key={slot.startTime} value={`${date}T${slot.startTime}`}>
                  {slot.startTime} - {slot.endTime}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="mt-5">
          <label
            htmlFor="pesan-address"
            className="mb-1.5 block text-sm font-medium text-ink"
          >
            Catatan Alamat (opsional)
          </label>
          <textarea
            id="pesan-address"
            value={addressNote}
            onChange={(e) => setAddressNote(e.target.value)}
            maxLength={300}
            rows={2}
            placeholder="Mis. Rumah Ibu Ratna, depan taman"
            className={fieldClass}
          />
        </div>

        <p className="mt-4 text-xs text-steel">
          Titik pertemuan mengikuti lokasi perangkat saat deteksi. Pastikan catatan
          alamat sesuai.
        </p>

        {notice && (
          <div className="mt-5">
            <Alert type="success" message={notice} />
          </div>
        )}
        {error && (
          <div className="mt-5">
            <Alert type="error" message={error} />
          </div>
        )}
        {quote !== null && (
          <div className="mt-5 flex items-center justify-between rounded-lg border border-hairline bg-surface-soft px-4 py-3 text-sm">
            <span className="text-steel">Estimasi total</span>
            <span className="text-base font-bold text-ink-deep">
              {formatRupiah(quote)}
            </span>
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="secondary"
            onClick={() => void handleQuote()}
            disabled={quoting || submitting || !startAt}
            loading={quoting}
          >
            {quoting ? 'Menghitung...' : 'Hitung Estimasi'}
          </Button>
          <Button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={submitting || quoting || !startAt}
            loading={submitting}
          >
            {submitting ? 'Mengirim...' : 'Kirim Permintaan'}
          </Button>
        </div>
      </Card>
    </main>
  );
}