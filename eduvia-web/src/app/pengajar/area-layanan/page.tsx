'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  getMyTeacherProfile,
  updateMyServiceArea,
} from '@/services/teacher-profile.service';
import type { TeacherOwnProfile } from '@/lib/validations';
import { ROUTES } from '@/lib/routes';
import Skeleton from '@/components/ui/skeleton';

function extractError(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const message = (err as { response?: { data?: { message?: string } } }).response?.data?.message;
    if (message) return message;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export default function PengajarAreaLayananPage() {
  const [profile, setProfile] = useState<TeacherOwnProfile | null>(null);
  const [areaLabel, setAreaLabel] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [radius, setRadius] = useState('5');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getMyTeacherProfile();
      setProfile(res.data);
      setAreaLabel(res.data.areaLabel ?? '');
      setLat(res.data.baseLatitude === null ? '' : String(res.data.baseLatitude));
      setLng(res.data.baseLongitude === null ? '' : String(res.data.baseLongitude));
      setRadius(String(res.data.serviceRadiusKm));
    } catch (err: unknown) {
      setError(extractError(err, 'Gagal memuat area layanan'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function useMyLocation() {
    setGeoError(null);
    setNotice(null);
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGeoError('Perangkat ini tidak mendukung deteksi lokasi.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLat(position.coords.latitude.toFixed(6));
        setLng(position.coords.longitude.toFixed(6));
        setNotice('Lokasi berhasil terdeteksi.');
        setLocating(false);
      },
      (geoErr) => {
        setGeoError(
          geoErr.code === geoErr.PERMISSION_DENIED
            ? 'Izin lokasi ditolak. Aktifkan izin lokasi di browser lalu coba lagi.'
            : 'Gagal mengambil lokasi. Coba lagi.',
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 },
    );
  }

  async function handleSave() {
    setError(null);
    setNotice(null);
    const latitude = Number(lat);
    const longitude = Number(lng);
    const serviceRadiusKm = Number(radius);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      setError('Titik pusat (latitude dan longitude) wajib diisi.');
      return;
    }
    if (!Number.isFinite(serviceRadiusKm) || serviceRadiusKm < 1 || serviceRadiusKm > 30) {
      setError('Radius layanan harus antara 1 dan 30 km.');
      return;
    }
    setSaving(true);
    try {
      await updateMyServiceArea({
        areaLabel: areaLabel.trim() || undefined,
        baseLatitude: latitude,
        baseLongitude: longitude,
        serviceRadiusKm,
      });
      setNotice('Area layanan berhasil disimpan.');
      await load();
    } catch (err: unknown) {
      setError(extractError(err, 'Gagal menyimpan area layanan'));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-48 w-full" />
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
        <h1 className="text-[28px] font-semibold text-ink-deep">Area Layanan</h1>
        <p className="text-ink-soft mt-1">
          Tentukan titik pusat dan radius area layanan. Pengajar baru muncul di
          pencarian setelah tarif, lokasi, bidang ajar, dan verifikasi lengkap.
        </p>
      </div>

      {notice && (
        <div className="mb-4 px-4 py-3 rounded-md border bg-success-bg border-success text-sm text-success">{notice}</div>
      )}
      {error && (
        <div className="mb-4 px-4 py-3 rounded-md border bg-critical-bg border-critical text-sm text-critical">{error}</div>
      )}

      <section className="border border-hairline rounded-lg p-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label htmlFor="area-label" className="block text-sm font-medium text-ink mb-1">
              Label Area
            </label>
            <input
              id="area-label"
              type="text"
              value={areaLabel}
              onChange={(e) => setAreaLabel(e.target.value)}
              placeholder="Mis. Kec. Tampan, Pekanbaru"
              className="w-full px-3 py-2 border border-hairline rounded-md text-sm bg-surface focus:ring-2 focus:ring-primary focus:border-primary outline-none"
            />
          </div>
          <div>
            <label htmlFor="area-lat" className="block text-sm font-medium text-ink mb-1">Latitude</label>
            <input
              id="area-lat"
              type="number"
              step="any"
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              placeholder="0.471000"
              className="w-full px-3 py-2 border border-hairline rounded-md text-sm bg-surface focus:ring-2 focus:ring-primary focus:border-primary outline-none"
            />
          </div>
          <div>
            <label htmlFor="area-lng" className="block text-sm font-medium text-ink mb-1">Longitude</label>
            <input
              id="area-lng"
              type="number"
              step="any"
              value={lng}
              onChange={(e) => setLng(e.target.value)}
              placeholder="101.383000"
              className="w-full px-3 py-2 border border-hairline rounded-md text-sm bg-surface focus:ring-2 focus:ring-primary focus:border-primary outline-none"
            />
          </div>
          <div>
            <label htmlFor="area-radius" className="block text-sm font-medium text-ink mb-1">
              Radius Layanan (km)
            </label>
            <input
              id="area-radius"
              type="number"
              min={1}
              max={30}
              value={radius}
              onChange={(e) => setRadius(e.target.value)}
              className="w-full px-3 py-2 border border-hairline rounded-md text-sm bg-surface focus:ring-2 focus:ring-primary focus:border-primary outline-none"
            />
            <p className="mt-1 text-xs text-ink-soft">Default 5 km, maksimal 30 km.</p>
          </div>
          <div className="md:col-span-2">
            <button
              type="button"
              onClick={useMyLocation}
              disabled={locating}
              className="px-4 py-2 bg-surface border border-hairline rounded-md text-sm font-medium text-ink hover:bg-surface-soft transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {locating ? 'Mendeteksi lokasi...' : 'Gunakan Lokasi Saya'}
            </button>
            {geoError && <p className="mt-2 text-xs text-critical">{geoError}</p>}
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving}
            className="px-5 py-2.5 bg-primary text-on-primary rounded-full text-sm font-medium hover:bg-primary-deep transition-colors disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : 'Simpan Area Layanan'}
          </button>
        </div>
      </section>

      <div className="mt-6">
        <Link href={ROUTES.pengajar.profil} className="text-sm font-medium text-primary hover:text-primary-deep">
          Kembali ke profil
        </Link>
      </div>
    </div>
  );
}