'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { getMyTeacherProfile, updateMyTeacherProfile } from '@/services/teacher-profile.service';
import type { TeacherOwnProfile } from '@/lib/validations';
import { ROUTES } from '@/lib/routes';
import Skeleton from '@/components/ui/skeleton';

const RANGES = [
  { jenjang: 'SD', min: 35_000, max: 60_000 },
  { jenjang: 'SMP', min: 40_000, max: 75_000 },
  { jenjang: 'SMA/SMK', min: 50_000, max: 100_000 },
];

function extractError(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const message = (err as { response?: { data?: { message?: string } } }).response?.data?.message;
    if (message) return message;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

function rupiah(value: number): string {
  return `Rp${value.toLocaleString('id-ID')}`;
}

export default function PengajarTarifPage() {
  const [profile, setProfile] = useState<TeacherOwnProfile | null>(null);
  const [rate, setRate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getMyTeacherProfile();
      setProfile(res.data);
      setRate(res.data.hourlyRate === null ? '' : String(res.data.hourlyRate));
    } catch (err: unknown) {
      setError(extractError(err, 'Gagal memuat tarif'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSave() {
    setError(null);
    setNotice(null);
    setWarnings([]);
    const value = Number(rate);
    if (!Number.isFinite(value) || value <= 0) {
      setError('Tarif per jam harus diisi dengan angka lebih dari 0.');
      return;
    }
    setSaving(true);
    try {
      const res = await updateMyTeacherProfile({ hourlyRate: value });
      setProfile(res.data);
      setWarnings(res.data.warnings ?? []);
      setNotice('Tarif berhasil disimpan.');
    } catch (err: unknown) {
      setError(extractError(err, 'Gagal menyimpan tarif'));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="p-6 bg-critical-bg border border-critical rounded-lg">
          <p className="text-critical">{error}</p>
          <button type="button" onClick={() => void load()} className="mt-3 px-3 py-1.5 bg-surface border border-critical rounded-md text-sm font-medium text-critical hover:bg-critical-bg">
            Coba lagi
          </button>
        </div>
      </div>
    );
  }

  if (!profile) return null;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-[28px] font-semibold text-ink-deep">Tarif</h1>
        <p className="text-ink-soft mt-1">
          Satu tarif berlaku untuk semua jenjang. Nilai di luar rentang rekomendasi
          hanya menampilkan peringatan, bukan penolakan.
        </p>
      </div>

      {notice && (
        <div className="mb-4 px-4 py-3 rounded-md border bg-success-bg border-success text-sm text-success">{notice}</div>
      )}
      {error && (
        <div className="mb-4 px-4 py-3 rounded-md border bg-critical-bg border-critical text-sm text-critical">{error}</div>
      )}
      {warnings.length > 0 && (
        <div className="mb-4 px-4 py-3 rounded-md border bg-attention-bg border-attention text-sm text-attention">
          <ul className="list-disc list-inside space-y-1">
            {warnings.map((w) => <li key={w}>{w}</li>)}
          </ul>
        </div>
      )}

      <section className="border border-hairline rounded-lg p-5 mb-6">
        <h2 className="text-lg font-semibold text-ink-deep mb-4">Tarif per Jam</h2>
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[200px]">
            <label htmlFor="tarif" className="block text-sm font-medium text-ink mb-1">
              Tarif per Jam (Rp)
            </label>
            <input
              id="tarif"
              type="number"
              min={1}
              step={1000}
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              placeholder="60000"
              className="w-full px-3 py-2 border border-hairline rounded-md text-sm bg-surface focus:ring-2 focus:ring-primary focus:border-primary outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving}
            className="px-5 py-2.5 bg-primary text-on-primary rounded-full text-sm font-medium hover:bg-primary-deep transition-colors disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : 'Simpan Tarif'}
          </button>
        </div>
      </section>

      <section className="border border-hairline rounded-lg p-5">
        <h2 className="text-lg font-semibold text-ink-deep mb-3">Rentang Rekomendasi</h2>
        <ul className="divide-y divide-hairline text-sm">
          {RANGES.map((range) => (
            <li key={range.jenjang} className="flex justify-between py-2">
              <span className="text-ink">{range.jenjang}</span>
              <span className="text-ink-soft">
                {rupiah(range.min)} – {rupiah(range.max)}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-6">
        <Link href={ROUTES.pengajar.profil} className="text-sm font-medium text-primary hover:text-primary-deep">
          Kembali ke profil
        </Link>
      </div>
    </div>
  );
}