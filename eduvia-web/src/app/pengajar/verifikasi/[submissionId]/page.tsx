'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { getMySubmission, formatDateIndonesia, formatFileSize } from '@/services/verification.service';
import { ROUTES } from '@/lib/routes';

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

export default function PengajarVerifikasiDetailPage() {
  const params = useParams<{ submissionId: string }>();
  const id = params?.submissionId ?? '';

  const [submission, setSubmission] = useState<Awaited<ReturnType<typeof getMySubmission>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getMySubmission(id);
      setSubmission(res);
    } catch (err: unknown) {
      setError(extractError(err, 'Gagal memuat detail pengajuan'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return <div className="max-w-3xl mx-auto px-4 py-10 text-sm text-ink-soft">Memuat detail pengajuan...</div>;
  }

  if (error || !submission) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10">
        <div className="border border-dashed border-hairline rounded-lg p-8 text-center">
          <p className="text-sm text-ink-soft mb-4">{error ?? 'Pengajuan tidak ditemukan.'}</p>
          <Link href={ROUTES.pengajar.verifikasi} className="inline-block px-5 py-2.5 bg-primary text-on-primary rounded-full text-sm font-medium hover:bg-primary-deep transition-colors">
            Kembali ke status verifikasi
          </Link>
        </div>
      </div>
    );
  }

  const s = submission;
  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="mb-6">
        <Link href={ROUTES.pengajar.verifikasi} className="text-sm text-primary hover:underline">
          ← Kembali ke status verifikasi
        </Link>
        <h1 className="text-[28px] font-semibold text-ink-deep mt-3">Detail Pengajuan</h1>
      </div>

      <section className="border border-hairline rounded-lg p-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <p className="text-sm text-ink-soft">Status</p>
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${STATUS_COLORS[s.status] ?? 'bg-surface-soft text-steel border-hairline'}`}>
              {STATUS_LABELS[s.status] ?? s.status}
            </span>
          </div>
          <div className="text-right text-sm text-ink-soft">
            <p>Diajukan {formatDateIndonesia(s.submittedAt)}</p>
            {s.reviewedAt && <p>Ditinjau {formatDateIndonesia(s.reviewedAt)}</p>}
          </div>
        </div>

        {s.adminNote && (
          <div className="p-3 rounded-md bg-attention-bg border border-attention text-sm text-attention mb-4">
            <span className="font-semibold">Catatan admin: </span>
            {s.adminNote}
          </div>
        )}

        <h2 className="text-sm font-semibold text-ink-deep mb-2">Dokumen</h2>
        <ul className="divide-y divide-hairline-soft">
          {s.documents.map((doc) => (
            <li key={doc.id} className="py-3 flex justify-between items-start">
              <div>
                <span className="text-sm text-ink font-medium">{doc.type}</span>
                <p className="text-xs text-charcoal">{doc.fileName}</p>
                <p className="text-xs text-disabled-text">{formatFileSize(doc.sizeBytes)}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}