'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { ZodError } from 'zod';
import {
  TeacherProfileFormSchema,
  TEACHER_TYPES,
  TEACHER_TYPE_LABELS,
  type TeacherProfileFormInput,
  type TeacherOwnProfile,
  type UpdateTeacherProfileRequest,
  type TeacherType,
} from '@/lib/validations';
import {
  getMyTeacherProfile,
  updateMyTeacherProfile,
} from '@/services/teacher-profile.service';
import { ROUTES } from '@/lib/routes';
import Skeleton from '@/components/ui/skeleton';

const STATUS_LABELS: Record<string, string> = {
  MENUNGGU_PENINJAUAN: 'Menunggu Peninjauan',
  TERVERIFIKASI: 'Terverifikasi',
  PERLU_PERBAIKAN: 'Perlu Perbaikan',
};

const STATUS_COLORS: Record<string, string> = {
  MENUNGGU_PENINJAUAN: 'bg-attention-bg text-attention border-attention',
  TERVERIFIKASI: 'bg-success-bg text-success border-success',
  PERLU_PERBAIKAN: 'bg-critical-bg text-critical',
};

const MISSING_LABELS: Record<string, string> = {
  HOURLY_RATE: 'Tarif per jam belum diisi',
  LOCATION: 'Lokasi dasar (koordinat) belum diisi',
  SUBJECTS: 'Bidang ajar belum diatur',
  VERIFICATION: 'Akun belum terverifikasi',
};

interface FormState {
  teacherType: '' | TeacherType;
  phone: string;
  bio: string;
  education: string;
  experience: string;
  hourlyRate: string;
  baseLatitude: string;
  baseLongitude: string;
  serviceRadiusKm: string;
}

const EMPTY_FORM: FormState = {
  teacherType: '',
  phone: '',
  bio: '',
  education: '',
  experience: '',
  hourlyRate: '',
  baseLatitude: '',
  baseLongitude: '',
  serviceRadiusKm: '5',
};

function profileToForm(profile: TeacherOwnProfile): FormState {
  return {
    teacherType: profile.teacherType ?? '',
    phone: profile.phone ?? '',
    bio: profile.bio ?? '',
    education: profile.education ?? '',
    experience: profile.experience ?? '',
    hourlyRate: profile.hourlyRate === null ? '' : String(profile.hourlyRate),
    baseLatitude: profile.baseLatitude === null ? '' : String(profile.baseLatitude),
    baseLongitude: profile.baseLongitude === null ? '' : String(profile.baseLongitude),
    serviceRadiusKm: String(profile.serviceRadiusKm),
  };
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

function formatRupiah(value: string): string {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) return '-';
  return `Rp${Math.round(number).toLocaleString('id-ID')}`;
}

export default function PengajarProfilPage() {
  const [profile, setProfile] = useState<TeacherOwnProfile | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getMyTeacherProfile();
      setProfile(response.data);
      setForm(profileToForm(response.data));
    } catch (err: unknown) {
      setError(extractError(err, 'Gagal memuat profil pengajar'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function useMyLocation() {
    setGeoError(null);
    if (!navigator.geolocation) {
      setGeoError('Browser tidak mendukung deteksi lokasi.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setForm((prev) => ({
          ...prev,
          baseLatitude: position.coords.latitude.toFixed(6),
          baseLongitude: position.coords.longitude.toFixed(6),
        }));
      },
      () => setGeoError('Gagal mengambil lokasi. Izinkan akses lokasi lalu coba lagi.'),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setNotice(null);
    setWarnings([]);

    let parsed: TeacherProfileFormInput;
    try {
      parsed = TeacherProfileFormSchema.parse(form);
    } catch (err: unknown) {
      setFormError(extractError(err, 'Data profil tidak valid'));
      return;
    }

    const payload: UpdateTeacherProfileRequest = {
      teacherType: parsed.teacherType === '' ? null : parsed.teacherType,
      phone: parsed.phone?.trim() ? parsed.phone.trim() : null,
      bio: parsed.bio?.trim() ? parsed.bio.trim() : null,
      education: parsed.education?.trim() ? parsed.education.trim() : null,
      experience: parsed.experience?.trim() ? parsed.experience.trim() : null,
    };
    if (parsed.hourlyRate !== undefined) payload.hourlyRate = parsed.hourlyRate;
    if (parsed.baseLatitude !== undefined) payload.baseLatitude = parsed.baseLatitude;
    if (parsed.baseLongitude !== undefined) payload.baseLongitude = parsed.baseLongitude;
    if (parsed.serviceRadiusKm !== undefined) payload.serviceRadiusKm = parsed.serviceRadiusKm;

    setSubmitting(true);
    try {
      const response = await updateMyTeacherProfile(payload);
      setProfile(response.data);
      setForm(profileToForm(response.data));
      setWarnings(response.data.warnings ?? []);
      setNotice('Profil berhasil disimpan.');
    } catch (err: unknown) {
      setFormError(extractError(err, 'Gagal menyimpan profil'));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="p-6 bg-critical-bg border border-critical rounded-lg">
          <p className="text-critical">{error}</p>
          <button
            type="button"
            onClick={() => void load()}
            className="mt-3 px-3 py-1.5 bg-surface border border-critical rounded-md text-sm font-medium text-critical hover:bg-critical-bg"
          >
            Coba lagi
          </button>
        </div>
      </div>
    );
  }

  if (!profile) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-[28px] font-semibold text-ink-deep">Profil Pengajar</h1>
          <p className="text-ink-soft mt-1">
            Lengkapi data diri, pengalaman, tarif, dan area layanan Anda.
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
            STATUS_COLORS[profile.verificationStatus] ?? 'bg-surface-soft text-steel border-hairline'
          }`}
        >
          {STATUS_LABELS[profile.verificationStatus] ?? profile.verificationStatus}
        </span>
      </div>

      {notice && (
        <div className="mb-4 px-4 py-3 rounded-md border bg-success-bg border-success text-sm text-success">
          {notice}
        </div>
      )}

      {warnings.length > 0 && (
        <div className="mb-4 px-4 py-3 rounded-md border bg-attention-bg border-attention text-sm text-attention">
          <ul className="list-disc list-inside space-y-1">
            {warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      )}

      {profile.missingForSearch.length > 0 && (
        <div className="mb-6 border border-hairline rounded-lg p-4 bg-surface-soft">
          <div className="flex items-center justify-between gap-3 mb-2">
            <h2 className="text-sm font-semibold text-ink-deep">Kelengkapan untuk tampil di pencarian</h2>
            <span className="text-xs text-ink-soft">
              {profile.isSearchable ? 'Siap dicari' : 'Belum siap dicari'}
            </span>
          </div>
          <ul className="space-y-1 text-sm text-ink">
            {profile.missingForSearch.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <span className="text-attention">•</span>
                {MISSING_LABELS[item] ?? item}
                {item === 'SUBJECTS' && (
                  <Link href={ROUTES.pengajar.bidangAjar} className="text-primary hover:text-primary-deep underline">
                    Atur bidang ajar
                  </Link>
                )}
                {item === 'VERIFICATION' && (
                  <Link href={ROUTES.pengajar.verifikasi} className="text-primary hover:text-primary-deep underline">
                    Perbaiki verifikasi
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {formError && (
          <div className="px-4 py-3 bg-critical-bg border border-critical rounded-md text-sm text-critical">
            {formError}
          </div>
        )}

        <section className="border border-hairline rounded-lg p-5">
          <h2 className="text-lg font-semibold text-ink-deep mb-4">Data Diri &amp; Pengalaman</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-ink mb-1">Nama</label>
              <input
                type="text"
                value={profile.name}
                disabled
                className="w-full px-3 py-2 border border-hairline rounded-md text-sm bg-surface-soft text-ink-soft"
              />
              <p className="mt-1 text-xs text-ink-soft">
                Nama mengikuti data akun dan belum dapat diubah di sini.
              </p>
            </div>

            <div>
              <label htmlFor="teacher-type" className="block text-sm font-medium text-ink mb-1">
                Jenis Pengajar
              </label>
              <select
                id="teacher-type"
                value={form.teacherType}
                onChange={(e) => updateField('teacherType', e.target.value as FormState['teacherType'])}
                className="w-full px-3 py-2 border border-hairline rounded-md text-sm bg-surface focus:ring-2 focus:ring-primary focus:border-primary outline-none"
              >
                <option value="">Belum ditentukan</option>
                {TEACHER_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {TEACHER_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="teacher-phone" className="block text-sm font-medium text-ink mb-1">
                Nomor Telepon
              </label>
              <input
                id="teacher-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                placeholder="08xxxxxxxxxx"
                className="w-full px-3 py-2 border border-hairline rounded-md text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none"
              />
            </div>

            <div>
              <label htmlFor="teacher-education" className="block text-sm font-medium text-ink mb-1">
                Pendidikan
              </label>
              <input
                id="teacher-education"
                type="text"
                value={form.education}
                onChange={(e) => updateField('education', e.target.value)}
                placeholder="Contoh: S1 Pendidikan Matematika"
                className="w-full px-3 py-2 border border-hairline rounded-md text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none"
              />
            </div>

            <div>
              <label htmlFor="teacher-experience" className="block text-sm font-medium text-ink mb-1">
                Pengalaman
              </label>
              <input
                id="teacher-experience"
                type="text"
                value={form.experience}
                onChange={(e) => updateField('experience', e.target.value)}
                placeholder="Contoh: Les privat 3 tahun"
                className="w-full px-3 py-2 border border-hairline rounded-md text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="teacher-bio" className="block text-sm font-medium text-ink mb-1">
                Bio
              </label>
              <textarea
                id="teacher-bio"
                value={form.bio}
                onChange={(e) => updateField('bio', e.target.value)}
                rows={4}
                maxLength={1000}
                placeholder="Ceritakan pendekatan mengajar Anda."
                className="w-full px-3 py-2 border border-hairline rounded-md text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none"
              />
              <p className="mt-1 text-xs text-ink-soft">{form.bio.length}/1000 karakter</p>
            </div>
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 bg-primary text-on-primary rounded-full text-sm font-medium hover:bg-primary-deep transition-colors disabled:opacity-50"
          >
            {submitting ? 'Menyimpan...' : 'Simpan Profil'}
          </button>
        </div>
      </form>
    </div>
  );
}