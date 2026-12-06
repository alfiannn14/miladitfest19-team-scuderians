'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ZodError } from 'zod';
import {
  JENJANG_LABELS,
  TEACHER_JENJANG,
  TeacherMatchRequestSchema,
  type SubjectSummary,
  type TeacherJenjang,
  type TeacherMatchRequest,
} from '@/lib/validations';
import { getSubjectCatalog } from '@/services/subject-catalog.service';
import { matchTeacher } from '@/services/teacher-match.service';
import { setSearchContext } from '@/lib/search-context';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/alert';

function extractError(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const data = (err as { response?: { data?: { message?: string } } }).response?.data;
    if (data?.message) return data.message;
  }
  if (err instanceof ZodError) return err.issues[0]?.message ?? fallback;
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

function extractCode(err: unknown): string | null {
  if (err && typeof err === 'object' && 'response' in err) {
    const data = (err as { response?: { data?: { code?: string } } }).response?.data;
    return data?.code ?? null;
  }
  return null;
}

interface Coordinates {
  latitude: number;
  longitude: number;
}

const selectClass =
  'w-full rounded-input border border-hairline bg-surface px-3.5 py-2.5 text-sm text-ink transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary';

export default function CariPengajarPage() {
  const router = useRouter();
  const params = useSearchParams();

  const [catalog, setCatalog] = useState<SubjectSummary[]>([]);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [jenjang, setJenjang] = useState<TeacherJenjang>(() => {
    const q = params.get('jenjang');
    return TEACHER_JENJANG.includes(q as TeacherJenjang)
      ? (q as TeacherJenjang)
      : 'SMP';
  });
  const [subjectId, setSubjectId] = useState(params.get('mapel') ?? '');

  const [location, setLocation] = useState<Coordinates | null>(null);
  const [locating, setLocating] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadCatalog = useCallback(async () => {
    setCatalogError(null);
    try {
      const response = await getSubjectCatalog();
      setCatalog(response.data);
    } catch (err: unknown) {
      setCatalogError(extractError(err, 'Gagal memuat mata pelajaran'));
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  function detectLocation() {
    setError(null);
    setNotice(null);
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setError('Perangkat ini tidak mendukung deteksi lokasi.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setNotice('Lokasi berhasil terdeteksi.');
        setLocating(false);
      },
      (geoError) => {
        setError(
          geoError.code === geoError.PERMISSION_DENIED
            ? 'Izin lokasi ditolak. Aktifkan izin lokasi di browser untuk mencari pengajar.'
            : 'Gagal mendeteksi lokasi. Coba lagi.',
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 },
    );
  }

  async function handleSearch() {
    setError(null);
    setNotice(null);
    if (!location) {
      setError('Deteksi lokasi Anda terlebih dahulu.');
      return;
    }

    let parsed: TeacherMatchRequest;
    try {
      parsed = TeacherMatchRequestSchema.parse({
        jenjang,
        subjectId,
        latitude: location.latitude,
        longitude: location.longitude,
      });
    } catch (err: unknown) {
      setError(extractError(err, 'Kriteria pencarian tidak valid'));
      return;
    }

    setSearching(true);
    try {
      const response = await matchTeacher(parsed);
      const teacher = response.data.teacher;
      setSearchContext({
        jenjang: parsed.jenjang,
        subjectId: parsed.subjectId,
        latitude: parsed.latitude,
        longitude: parsed.longitude,
        distanceKm: response.data.distanceKm,
      });
      const query = new URLSearchParams({
        jenjang: parsed.jenjang,
        mapel: parsed.subjectId,
      });
      router.push(`${ROUTES.pencari.detailPengajar(teacher.id)}?${query.toString()}`);
    } catch (err: unknown) {
      const code = extractCode(err);
      if (code === 'NO_TEACHER_AVAILABLE') {
        setError(
          'Belum ada pengajar yang cocok. Coba mata pelajaran atau jenjang lain.',
        );
      } else {
        setError(extractError(err, 'Gagal mencari pengajar'));
      }
    } finally {
      setSearching(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 md:py-14">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-ink-deep">
          Cari Pengajar
        </h1>
        <p className="mt-2 max-w-2xl text-steel">
          Pilih mata pelajaran dan jenjang, lalu deteksi lokasi Anda. Sistem akan
          memilih satu pengajar terverifikasi terdekat yang sesuai kriteria.
        </p>
      </div>

      <section className="rounded-card border border-hairline bg-surface p-5 shadow-elevation-1 md:p-7">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label
              htmlFor="cari-mapel"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Mata Pelajaran
            </label>
            <select
              id="cari-mapel"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className={selectClass}
            >
              <option value="">Pilih mata pelajaran</option>
              {catalog.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
            {catalogError && (
              <p className="mt-2 text-sm text-critical">
                {catalogError}{' '}
                <button
                  type="button"
                  onClick={() => void loadCatalog()}
                  className="font-semibold underline"
                >
                  Muat ulang
                </button>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="cari-jenjang"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Jenjang
            </label>
            <select
              id="cari-jenjang"
              value={jenjang}
              onChange={(e) => setJenjang(e.target.value as TeacherJenjang)}
              className={selectClass}
            >
              {TEACHER_JENJANG.map((value) => (
                <option key={value} value={value}>
                  {JENJANG_LABELS[value]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 border-t border-hairline pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={detectLocation}
              disabled={locating}
            >
              <svg
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17.657 16.657L13.414 12.414m-6.828 4.243L10.586 12.9m.05-8.95a7.5 7.5 0 100 15 7.5 7.5 0 000-15z"
                />
              </svg>
              {locating
                ? 'Mendeteksi lokasi...'
                : location
                  ? 'Perbarui Lokasi'
                  : 'Deteksi Lokasi Saya'}
            </Button>
            {location ? (
              <span className="inline-flex items-center gap-1.5 text-sm text-success">
                <span className="h-1.5 w-1.5 rounded-full bg-success" />
                {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}
              </span>
            ) : (
              <span className="text-sm text-steel">
                Lokasi diperlukan sebelum mencari.
              </span>
            )}
          </div>

          <Button
            type="button"
            onClick={() => void handleSearch()}
            disabled={searching || !location || !subjectId}
            loading={searching}
          >
            {searching ? 'Mencari...' : 'Cari Pengajar Terdekat'}
          </Button>
        </div>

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
      </section>
    </main>
  );
}