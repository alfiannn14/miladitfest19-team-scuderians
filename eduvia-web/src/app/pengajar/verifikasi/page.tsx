'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSession } from '@/lib/session';
import { me as meApi } from '@/services/auth.service';
import { getMyTeacherProfile } from '@/services/teacher-profile.service';
import {
  listMySubmissions,
  formatDateIndonesia,
  formatFileSize,
  type MySubmissionListResponse,
} from '@/services/verification.service';
import type { TeacherOwnProfile } from '@/lib/validations';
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

function extractError(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const message = (err as { response?: { data?: { message?: string } } }).response?.data?.message;
    if (message) return message;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export default function PengajarVerifikasiPage() {
  const { user } = useSession();
  const [profile, setProfile] = useState<TeacherOwnProfile | null>(null);
  const [history, setHistory] = useState<MySubmissionListResponse['data']>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const profileRes = await getMyTeacherProfile();
      setProfile(profileRes.data);
      try {
        const hist = await listMySubmissions({ limit: '10' });
        setHistory(hist.data);
      } catch {
        setHistory([]);
      }
    } catch (err: unknown) {
      setError(extractError(err, 'Gagal memuat status verifikasi'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const submission = user?.verificationSubmission;
  const status = profile?.verificationStatus ?? user?.teacherProfile?.verificationStatus ?? '';

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (error) {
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

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-[28px] font-semibold text-ink-deep">Status Verifikasi</h1>
        <p className="text-ink-soft mt-1">Pantau pengajuan verifikasi akun pengajar Anda.</p>
      </div>

      <section className="border border-hairline rounded-lg p-6 mb-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-ink-deep">Verifikasi Akun Pengajar</h2>
            <p className="text-sm text-charcoal">Status: <span className="font-medium text-ink">{STATUS_LABELS[status] ?? status}</span></p>
          </div>
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${STATUS_COLORS[status] ?? 'bg-surface-soft text-steel border-hairline'}`}>
            {STATUS_LABELS[status] ?? status}
          </span>
        </div>

        {status === 'MENUNGGU_PENINJAUAN' && (
          <p className="text-sm text-ink-soft mb-4">
            Pengajuan sedang ditinjau admin. Belum ada estimasi waktu.
          </p>
        )}
        {status === 'TERVERIFIKASI' && profile?.verifiedAt && (
          <p className="text-sm text-success mb-4">Terverifikasi pada {formatDateIndonesia(profile.verifiedAt)}.</p>
        )}
        {status === 'PERLU_PERBAIKAN' && (
          <div className="mb-4">
            {submission?.adminNote && (
              <div className="p-3 rounded-md bg-attention-bg border border-attention text-sm text-attention mb-3">
                <span className="font-semibold">Catatan admin: </span>
                {submission.adminNote}
              </div>
            )}
            <Link
              href={ROUTES.pengajar.kirimVerifikasi}
              className="inline-block px-5 py-2.5 bg-primary text-on-primary rounded-full text-sm font-medium hover:bg-primary-deep transition-colors"
            >
              Perbaiki dan kirim ulang
            </Link>
          </div>
        )}

        {submission && (
          <div className="mt-4 pt-4 border-t border-hairline">
            <h3 className="text-sm font-semibold text-ink-deep mb-2">Dokumen yang diunggah</h3>
            <ul className="divide-y divide-hairline-soft">
              {submission.documents.length > 0 ? (
                submission.documents.map((doc) => (
                  <li key={doc.id} className="py-3 flex justify-between items-start">
                    <div>
                      <span className="text-sm text-ink font-medium">{doc.type}</span>
                      <p className="text-xs text-charcoal">{doc.fileName}</p>
                      <p className="text-xs text-disabled-text">{formatFileSize(doc.sizeBytes)}</p>
                    </div>
                  </li>
                ))
              ) : (
                <p className="text-sm text-disabled-text">Belum ada dokumen yang tercatat.</p>
              )}
            </ul>
          </div>
        )}
      </section>

      <section className="border border-hairline rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-hairline">
          <h2 className="text-lg font-semibold text-ink-deep">Riwayat Pengajuan</h2>
        </div>
        {history.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-ink-soft">Belum ada riwayat pengajuan.</div>
        ) : (
          <ul className="divide-y divide-hairline">
            {history.map((item) => (
              <li key={item.id}>
                <Link
                  href={ROUTES.pengajar.detailVerifikasi(item.id)}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-surface-soft transition-colors"
                >
                  <div>
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${STATUS_COLORS[item.status] ?? 'bg-surface-soft text-steel border-hairline'}`}>
                      {STATUS_LABELS[item.status] ?? item.status}
                    </span>
                    <p className="text-sm text-ink-soft mt-1">Diajukan {formatDateIndonesia(item.submittedAt)}</p>
                  </div>
                  <span className="text-sm text-primary">Lihat detail →</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}