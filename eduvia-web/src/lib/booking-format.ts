import type { BookingStatus } from '@/lib/validations';

export function extractError(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const data = (err as { response?: { data?: { message?: string } } })
      .response?.data;
    if (data?.message) return data.message;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

export function extractCode(err: unknown): string | null {
  if (err && typeof err === 'object' && 'response' in err) {
    const data = (err as { response?: { data?: { code?: string } } }).response
      ?.data;
    return data?.code ?? null;
  }
  return null;
}

export const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

export function formatRupiah(value: number | null | undefined): string {
  if (value === null || value === undefined) return '-';
  return rupiah.format(value);
}

const DATE_TIME_FORMAT = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Jakarta',
});

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return DATE_TIME_FORMAT.format(date);
}

export function statusVariant(
  status: BookingStatus,
): 'success' | 'attention' | 'warning' | 'critical' | 'neutral' {
  switch (status) {
    case 'DITERIMA':
      return 'success';
    case 'MENUNGGU_KONFIRMASI':
      return 'attention';
    case 'DITOLAK':
      return 'critical';
    case 'DIBATALKAN':
      return 'neutral';
    case 'SELESAI':
      return 'warning';
    default:
      return 'neutral';
  }
}

/**
 * Ubah nilai datetime-local (Asia/Jakarta) menjadi ISO string UTC.
 */
export function jakartaLocalToIso(value: string): string {
  return new Date(`${value}:00+07:00`).toISOString();
}

export const BOOKING_ERROR_MESSAGES: Record<string, string> = {
  TEACHER_NOT_BOOKABLE: 'Pengajar belum dapat menerima pemesanan.',
  SUBJECT_NOT_OFFERED:
    'Pengajar tidak mengajar mata pelajaran dan jenjang tersebut.',
  OUT_OF_SERVICE_AREA: 'Lokasi Anda di luar area layanan pengajar.',
  OUTSIDE_AVAILABILITY: 'Jadwal pemesanan di luar ketersediaan pengajar.',
  SCHEDULE_CONFLICT: 'Jadwal bentrok dengan pemesanan lain.',
  SESSION_NOT_STARTED: 'Sesi belum dimulai, tidak dapat diselesaikan.',
  INVALID_STATUS_TRANSITION: 'Perubahan status tidak valid.',
  NOT_FOUND: 'Data tidak ditemukan.',
};