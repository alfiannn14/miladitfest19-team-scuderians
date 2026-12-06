'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  JENJANG_LABELS,
  TEACHER_TYPE_LABELS,
  type TeacherDetail,
} from '@/lib/validations';
import { getTeacher } from '@/services/teacher-detail.service';
import { getSearchContext } from '@/lib/search-context';
import { DAY_LABELS } from '@/lib/validations';
import { ROUTES } from '@/lib/routes';
import { formatRupiah } from '@/lib/booking-format';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

function extractError(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const data = (err as { response?: { data?: { message?: string } } }).response?.data;
    if (data?.message) return data.message;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export default function DetailPengajarPage() {
  const params = useParams<{ teacherId: string }>();
  const router = useRouter();
  const teacherId = params?.teacherId ?? '';

  const [teacher, setTeacher] = useState<TeacherDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const ctx = getSearchContext();
      const response = await getTeacher(
        teacherId,
        ctx ? { latitude: ctx.latitude, longitude: ctx.longitude } : undefined,
      );
      setTeacher(response.data);
    } catch (err: unknown) {
      setError(extractError(err, 'Gagal memuat detail pengajar'));
    } finally {
      setLoading(false);
    }
  }, [teacherId]);

  useEffect(() => {
    void load();
  }, [load]);

  function handleBook() {
    if (!getSearchContext()) {
      router.push(ROUTES.pencari.cari);
      return;
    }
    router.push(ROUTES.pencari.pesan(teacherId));
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10">
        <Skeleton className="h-4 w-40" />
        <Card className="mt-6 p-6">
          <div className="flex items-center gap-4">
            <Skeleton variant="circle" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-4 w-64" />
            </div>
          </div>
          <div className="mt-6 space-y-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </Card>
      </main>
    );
  }

  if (error || !teacher) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10">
        <Card className="p-8 text-center">
          <p className="mb-4 text-sm text-steel">
            {error ?? 'Pengajar tidak ditemukan.'}
          </p>
          <Link
            href={ROUTES.pencari.cari}
            className="inline-flex h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-deep"
          >
            Kembali ke pencarian
          </Link>
        </Card>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 md:py-10">
      <div className="mb-6">
        <Link
          href={ROUTES.pencari.cari}
          className="text-sm font-medium text-primary hover:underline"
        >
          ← Kembali ke pencarian
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="space-y-6 lg:col-span-2">
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-hairline bg-surface-soft p-5 md:p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-2xl font-semibold text-on-primary">
                  {teacher.name.trim().charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-xl font-bold text-ink-deep md:text-2xl">
                      {teacher.name}
                    </h1>
                    {teacher.verificationStatus === 'TERVERIFIKASI' && (
                      <Badge label="Terverifikasi" variant="success" />
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-steel">
                    {teacher.teacherType && (
                      <span>{TEACHER_TYPE_LABELS[teacher.teacherType]}</span>
                    )}
                    {teacher.areaLabel && <span>· {teacher.areaLabel}</span>}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-6 p-5 md:p-6">
              {(teacher.education || teacher.experience) && (
                <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                  {teacher.education && (
                    <div>
                      <dt className="text-steel">Pendidikan</dt>
                      <dd className="mt-0.5 font-medium text-ink">
                        {teacher.education}
                      </dd>
                    </div>
                  )}
                  {teacher.experience && (
                    <div>
                      <dt className="text-steel">Pengalaman</dt>
                      <dd className="mt-0.5 font-medium text-ink">
                        {teacher.experience}
                      </dd>
                    </div>
                  )}
                </dl>
              )}

              {teacher.bio && (
                <p className="whitespace-pre-line text-sm text-charcoal">
                  {teacher.bio}
                </p>
              )}

              <div>
                <h2 className="mb-2 text-sm font-semibold text-ink">Bidang Ajar</h2>
                {teacher.subjects.length === 0 ? (
                  <p className="text-sm text-steel">Belum ada bidang ajar.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {teacher.subjects.map((subject) => (
                      <span
                        key={`${subject.subjectId}:${subject.jenjang}`}
                        className="rounded-full border border-hairline bg-surface-soft px-3 py-1 text-sm text-ink"
                      >
                        {subject.name} · {JENJANG_LABELS[subject.jenjang]}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h2 className="mb-2 text-sm font-semibold text-ink">
                  Jadwal Mingguan
                </h2>
                {teacher.availabilities.length === 0 ? (
                  <p className="text-sm text-steel">
                    Pengajar belum mengisi jadwal.
                  </p>
                ) : (
                  <ul className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                    {teacher.availabilities.map((slot) => (
                      <li
                        key={`${slot.day}:${slot.date ?? 'weekly'}:${slot.startTime}-${slot.endTime}`}
                        className="rounded-md border border-hairline px-3 py-2 text-ink"
                      >
                        <span className="font-medium">{DAY_LABELS[slot.day]}</span>{' '}
                        <span className="text-steel">
                          {slot.startTime} - {slot.endTime}
                        </span>
                        {slot.date && (
                          <span className="text-steel"> · {slot.date}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <p className="text-xs text-steel">
                Badge Terverifikasi bukan jaminan mutlak atas kualitas sesi.
              </p>
            </div>
          </Card>
        </div>

        {/* Booking panel */}
        <div className="lg:col-span-1">
          <Card className="p-5 lg:sticky lg:top-24">
            <p className="text-sm text-steel">Tarif per jam</p>
            <p className="mt-1 text-2xl font-bold text-ink-deep">
              {teacher.hourlyRate === null
                ? '-'
                : `${formatRupiah(teacher.hourlyRate)} / jam`}
            </p>
            {teacher.distanceKm != null && (
              <p className="mt-1 text-sm text-steel">
                {teacher.distanceKm} km dari lokasi Anda
              </p>
            )}
            <div className="mt-5">
              <Button type="button" className="w-full" onClick={handleBook}>
                Pesan Sesi
              </Button>
            </div>
            <p className="mt-3 text-center text-xs text-steel">
              Anda dapat meninjau ringkasan biaya sebelum mengirim permintaan.
            </p>
          </Card>
        </div>
      </div>
    </main>
  );
}