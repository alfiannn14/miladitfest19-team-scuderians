'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ZodError } from 'zod';
import {
  ALL_DAYS,
  DAY_LABELS,
  ReplaceAvailabilitiesSchema,
  type AvailabilityDay,
  type AvailabilityItem,
  type ReplaceAvailabilitiesRequest,
} from '@/lib/validations';
import {
  getMyAvailabilities,
  replaceMyAvailabilities,
} from '@/services/teacher-availability.service';
import { ROUTES } from '@/lib/routes';
import Skeleton from '@/components/ui/skeleton';

const DAY_ORDER = new Map<AvailabilityDay, number>(ALL_DAYS.map((day, index) => [day, index]));

const DAY_FROM_JS: AvailabilityDay[] = [
  'MINGGU',
  'SENIN',
  'SELASA',
  'RABU',
  'KAMIS',
  'JUMAT',
  'SABTU',
];

function dayFromDate(date: string): AvailabilityDay {
  const [year, month, day] = date.split('-').map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  return DAY_FROM_JS[utc.getUTCDay()];
}

function extractError(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const message = (err as { response?: { data?: { message?: string } } }).response?.data?.message;
    if (message) return message;
  }
  if (err instanceof ZodError) return err.issues[0]?.message ?? fallback;
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

function sortItems(items: AvailabilityItem[]): AvailabilityItem[] {
  return [...items].sort((a, b) => {
    const dateDiff = (a.date ?? '').localeCompare(b.date ?? '');
    if (dateDiff !== 0) return dateDiff;
    const dayDiff = (DAY_ORDER.get(a.day) ?? 99) - (DAY_ORDER.get(b.day) ?? 99);
    if (dayDiff !== 0) return dayDiff;
    return a.startTime < b.startTime ? -1 : a.startTime > b.startTime ? 1 : 0;
  });
}

function keyOf(item: AvailabilityItem): string {
  return `${item.day}:${item.date ?? 'weekly'}:${item.startTime}-${item.endTime}`;
}

function formatDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  const value = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(value);
}

export default function PengajarJadwalPage() {
  const [items, setItems] = useState<AvailabilityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [newDay, setNewDay] = useState<AvailabilityDay>('SENIN');
  const [newDate, setNewDate] = useState('');
  const [newStart, setNewStart] = useState('09:00');
  const [newEnd, setNewEnd] = useState('11:00');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const mine = await getMyAvailabilities();
      setItems(sortItems(mine.data));
    } catch (err: unknown) {
      setError(extractError(err, 'Gagal memuat jadwal ketersediaan'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function handleAdd() {
    setFormError(null);
    setNotice(null);
    const date = newDate.trim() === '' ? null : newDate.trim();
    const day = date ? dayFromDate(date) : newDay;
    const candidate = sortItems([
      ...items,
      { day, date, startTime: newStart, endTime: newEnd },
    ]);
    const parsed = ReplaceAvailabilitiesSchema.safeParse({ items: candidate });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Jadwal tidak valid');
      return;
    }
    setItems(candidate);
    setNewDate('');
  }

  function handleRemove(item: AvailabilityItem) {
    setFormError(null);
    setNotice(null);
    setItems((prev) => prev.filter((current) => keyOf(current) !== keyOf(item)));
  }

  async function handleSave() {
    setFormError(null);
    setNotice(null);
    let parsed: ReplaceAvailabilitiesRequest;
    try {
      parsed = ReplaceAvailabilitiesSchema.parse({ items });
    } catch (err: unknown) {
      setFormError(extractError(err, 'Jadwal tidak valid'));
      return;
    }
    setSaving(true);
    try {
      const response = await replaceMyAvailabilities(parsed);
      setItems(sortItems(response.data));
      setNotice('Jadwal ketersediaan berhasil disimpan.');
    } catch (err: unknown) {
      setFormError(extractError(err, 'Gagal menyimpan jadwal ketersediaan'));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-56 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="p-6 bg-critical-bg border border-critical rounded-lg">
          <p className="text-critical">{error}</p>
          <button type="button" onClick={() => void load()} className="mt-3 px-3 py-1.5 bg-surface border border-critical rounded-md text-sm font-medium text-critical hover:bg-critical-bg">
            Coba lagi
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-[28px] font-semibold text-ink-deep">Jadwal Tersedia</h1>
        <p className="text-ink-soft mt-1">
          Atur hari dan jam Anda bersedia mengajar. Isi tanggal untuk slot khusus
          pada tanggal tertentu, atau biarkan kosong untuk jadwal berulang tiap
          minggu. Perubahan tidak memengaruhi pesanan yang sudah diterima.
        </p>
      </div>

      {notice && (
        <div className="mb-4 px-4 py-3 rounded-md border bg-success-bg border-success text-sm text-success">{notice}</div>
      )}
      {formError && (
        <div className="mb-4 px-4 py-3 rounded-md border bg-critical-bg border-critical text-sm text-critical">{formError}</div>
      )}

      <section className="border border-hairline rounded-lg p-5 mb-6">
        <h2 className="text-lg font-semibold text-ink-deep mb-4">Tambah Jadwal</h2>
        <div className="grid grid-cols-1 md:grid-cols-[1fr_160px_140px_140px_auto] gap-3 items-end">
          <div>
            <label htmlFor="availability-day" className="block text-sm font-medium text-ink mb-1">Hari</label>
            <select
              id="availability-day"
              value={newDay}
              onChange={(e) => setNewDay(e.target.value as AvailabilityDay)}
              className="w-full px-3 py-2 border border-hairline rounded-md text-sm bg-surface focus:ring-2 focus:ring-primary focus:border-primary outline-none"
            >
              {ALL_DAYS.map((day) => (
                <option key={day} value={day}>{DAY_LABELS[day]}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="availability-date" className="block text-sm font-medium text-ink mb-1">Tanggal (opsional)</label>
            <input
              id="availability-date"
              type="date"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              className="w-full px-3 py-2 border border-hairline rounded-md text-sm bg-surface focus:ring-2 focus:ring-primary focus:border-primary outline-none"
            />
          </div>
          <div>
            <label htmlFor="availability-start" className="block text-sm font-medium text-ink mb-1">Mulai</label>
            <input
              id="availability-start"
              type="time"
              value={newStart}
              onChange={(e) => setNewStart(e.target.value)}
              className="w-full px-3 py-2 border border-hairline rounded-md text-sm bg-surface focus:ring-2 focus:ring-primary focus:border-primary outline-none"
            />
          </div>
          <div>
            <label htmlFor="availability-end" className="block text-sm font-medium text-ink mb-1">Selesai</label>
            <input
              id="availability-end"
              type="time"
              value={newEnd}
              onChange={(e) => setNewEnd(e.target.value)}
              className="w-full px-3 py-2 border border-hairline rounded-md text-sm bg-surface focus:ring-2 focus:ring-primary focus:border-primary outline-none"
            />
          </div>
          <button
            type="button"
            onClick={handleAdd}
            className="px-4 py-2 bg-surface border border-hairline rounded-md text-sm font-medium text-ink hover:bg-surface-soft transition-colors"
          >
            Tambah
          </button>
        </div>
      </section>

      <section className="border border-hairline rounded-lg overflow-x-auto">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-hairline">
          <h2 className="text-lg font-semibold text-ink-deep">Jadwal Terpilih</h2>
          <span className="text-sm text-ink-soft">{items.length} slot jadwal</span>
        </div>
        {items.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-ink-soft">
            Belum ada jadwal. Tanpa jadwal, pencari tidak dapat memesan sesi Anda.
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-surface-soft text-left text-xs uppercase tracking-wide text-ink-soft">
              <tr>
                <th className="px-5 py-3 font-medium">Hari</th>
                <th className="px-5 py-3 font-medium">Tanggal</th>
                <th className="px-5 py-3 font-medium">Mulai</th>
                <th className="px-5 py-3 font-medium">Selesai</th>
                <th className="px-5 py-3 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={keyOf(item)} className="border-t border-hairline">
                  <td className="px-5 py-3 text-ink">{DAY_LABELS[item.day]}</td>
                  <td className="px-5 py-3 text-ink-soft">
                    {item.date ? formatDate(item.date) : 'Berulang'}
                  </td>
                  <td className="px-5 py-3 text-ink-soft">{item.startTime}</td>
                  <td className="px-5 py-3 text-ink-soft">{item.endTime}</td>
                  <td className="px-5 py-3 text-right">
                    <button type="button" onClick={() => handleRemove(item)} className="text-sm font-medium text-critical hover:text-critical">
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <div className="flex items-center justify-between gap-4 mt-6">
        <Link href={ROUTES.pengajar.profil} className="text-sm font-medium text-primary hover:text-primary-deep">
          Kembali ke profil
        </Link>
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving}
          className="px-5 py-2.5 bg-primary text-on-primary rounded-full text-sm font-medium hover:bg-primary-deep transition-colors disabled:opacity-50"
        >
          {saving ? 'Menyimpan...' : 'Simpan Jadwal'}
        </button>
      </div>
    </div>
  );
}