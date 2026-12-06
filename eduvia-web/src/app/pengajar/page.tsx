'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  type TeacherOwnProfile,
  type BookingDetail,
  BOOKING_STATUS_LABELS,
} from '@/lib/validations';
import { getMyTeacherProfile, updateMyTeacherProfile } from '@/services/teacher-profile.service';
import { listTeacherBookings } from '@/services/booking.service';
import { useSession } from '@/lib/session';
import { ROUTES } from '@/lib/routes';
import { formatDateTime, formatRupiah, statusVariant } from '@/lib/booking-format';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Alert } from '@/components/alert';
import Skeleton from '@/components/ui/skeleton';

const STATUS_LABELS: Record<string, string> = {
  MENUNGGU_PENINJAUAN: 'Menunggu Peninjauan',
  TERVERIFIKASI: 'Terverifikasi',
  PERLU_PERBAIKAN: 'Perlu Perbaikan',
};

const STATUS_VARIANT: Record<string, 'success' | 'critical' | 'attention'> = {
  TERVERIFIKASI: 'success',
  PERLU_PERBAIKAN: 'critical',
  MENUNGGU_PENINJAUAN: 'attention',
};

const MISSING_LABELS: Record<string, { label: string; href?: string; cta?: string }> = {
  HOURLY_RATE: { label: 'Tarif per jam belum diisi', href: ROUTES.pengajar.tarif, cta: 'Isi tarif' },
  LOCATION: { label: 'Lokasi dasar belum diisi', href: ROUTES.pengajar.areaLayanan, cta: 'Atur lokasi' },
  SUBJECTS: { label: 'Bidang ajar belum diatur', href: ROUTES.pengajar.bidangAjar, cta: 'Atur bidang ajar' },
  VERIFICATION: { label: 'Akun belum terverifikasi', href: ROUTES.pengajar.verifikasi, cta: 'Lihat verifikasi' },
};

function extractError(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const message = (err as { response?: { data?: { message?: string } } }).response?.data?.message;
    if (message) return message;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export default function PengajarDashboardPage() {
  const { user } = useSession();
  const [profile, setProfile] = useState<TeacherOwnProfile | null>(null);
  const [bookings, setBookings] = useState<BookingDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toggling, setToggling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [profileRes, bookingsRes] = await Promise.all([
        getMyTeacherProfile(),
        listTeacherBookings({ tab: 'aktif', limit: '5' }),
      ]);
      setProfile(profileRes.data);
      setBookings(bookingsRes.data);
    } catch (err: unknown) {
      setError(extractError(err, 'Gagal memuat dashboard'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggleAccepting() {
    if (!profile) return;
    setToggling(true);
    setError(null);
    try {
      const res = await updateMyTeacherProfile({
        isAcceptingBookings: !profile.isAcceptingBookings,
      });
      setProfile(res.data);
    } catch (err: unknown) {
      setError(extractError(err, 'Gagal mengubah status penerimaan pesanan'));
    } finally {
      setToggling(false);
    }
  }

  const submission = user?.verificationSubmission;
  const status = profile?.verificationStatus ?? user?.teacherProfile?.verificationStatus ?? '';

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-8">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8">
        <Alert type="error" message={error} />
      </div>
    );
  }

  if (!profile) return null;

  const missing = profile.missingForSearch.length;
  const completion = Math.max(0, 4 - missing);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-ink-deep md:text-3xl">
          Halo, {profile.name}
        </h1>
        <p className="mt-1 text-steel">
          Ringkasan aktivitas dan kelengkapan profil pengajar Anda.
        </p>
      </div>

      {error && (
        <div className="mb-4">
          <Alert type="error" message={error} />
        </div>
      )}

      {/* Status verifikasi + checklist */}
      <Card className="mb-6 p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-ink-deep">Status Verifikasi</h2>
            <p className="mt-0.5 text-sm text-steel">
              {STATUS_LABELS[status] ?? status}
              {profile.verifiedAt ? ` · ${formatDateTime(profile.verifiedAt)}` : ''}
            </p>
          </div>
          <Badge
            label={STATUS_LABELS[status] ?? status}
            variant={STATUS_VARIANT[status] ?? 'neutral'}
          />
        </div>

        {submission?.adminNote && status === 'PERLU_PERBAIKAN' && (
          <div className="mt-4">
            <Alert
              type="warning"
              title="Catatan admin"
              message={submission.adminNote}
            />
          </div>
        )}

        <div className="mt-5">
          {missing > 0 ? (
            <div className="rounded-lg border border-hairline bg-surface-soft p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-ink-deep">
                  Daftar Periksa Penyiapan
                </h3>
                <span className="text-xs text-steel">
                  {completion}/4 lengkap · {profile.isSearchable ? 'Siap dicari' : 'Belum siap dicari'}
                </span>
              </div>
              <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-hairline">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${(completion / 4) * 100}%` }}
                />
              </div>
              <ul className="space-y-2 text-sm">
                {profile.missingForSearch.map((item) => {
                  const meta = MISSING_LABELS[item];
                  return (
                    <li key={item} className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-attention" />
                        {meta?.label ?? item}
                      </span>
                      {meta?.href && (
                        <Link
                          href={meta.href}
                          className="shrink-0 font-medium text-primary hover:underline"
                        >
                          {meta.cta}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <Alert
              type="success"
              message="Profil lengkap dan siap tampil di pencarian."
            />
          )}
        </div>
      </Card>

      {/* Menerima pesanan */}
      <Card className="mb-6 flex flex-wrap items-center justify-between gap-3 p-5 md:p-6">
        <div>
          <h2 className="text-lg font-semibold text-ink-deep">Menerima Pesanan</h2>
          <p className="mt-0.5 text-sm text-steel">
            {profile.isAcceptingBookings
              ? 'Saat ini Anda menerima permintaan pemesanan baru.'
              : 'Saat ini Anda tidak menerima permintaan pemesanan baru.'}
          </p>
        </div>
        <Button
          type="button"
          variant={profile.isAcceptingBookings ? 'secondary' : 'primary'}
          onClick={() => void toggleAccepting()}
          disabled={toggling}
          loading={toggling}
        >
          {toggling
            ? 'Menyimpan...'
            : profile.isAcceptingBookings
              ? 'Nonaktifkan'
              : 'Aktifkan'}
        </Button>
      </Card>

      {/* Permintaan masuk */}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-hairline px-5 py-4">
          <h2 className="text-lg font-semibold text-ink-deep">Permintaan Masuk Terbaru</h2>
          <Link
            href={ROUTES.pengajar.permintaan()}
            className="text-sm font-medium text-primary hover:underline"
          >
            Lihat semua
          </Link>
        </div>
        {bookings.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-steel">
            Belum ada permintaan masuk.
          </div>
        ) : (
          <ul className="divide-y divide-hairline">
            {bookings.map((item) => (
              <li key={item.id}>
                <Link
                  href={ROUTES.pengajar.detailPermintaan(item.id)}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-surface-soft"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-ink-deep">
                        {'seeker' in item ? item.seeker.name : 'Pemesanan'}
                      </span>
                      <Badge
                        label={BOOKING_STATUS_LABELS[item.status]}
                        variant={statusVariant(item.status)}
                      />
                    </div>
                    <p className="mt-1 text-sm text-steel">
                      {item.subject.name} · {item.jenjang} · {formatDateTime(item.startAt)} ·{' '}
                      {item.durationHours} jam
                    </p>
                  </div>
                  <span className="text-sm font-bold text-ink-deep">
                    {formatRupiah(item.totalPrice)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}