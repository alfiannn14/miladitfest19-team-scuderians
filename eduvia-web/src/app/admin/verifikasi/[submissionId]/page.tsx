'use client';

import {
  getSubmissionDetail,
  approveSubmission,
  rejectSubmission,
  getDocumentSignedUrl,
  formatDateIndonesia,
  formatFileSize,
} from '@/services/verification.service';
import {
  ApproveSubmissionRequestSchema,
  RejectSubmissionRequestSchema,
  type ApproveSubmissionRequest,
  type RejectSubmissionRequest,
} from '@/lib/validations';
import Link from 'next/link';
import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Skeleton from '@/components/ui/skeleton';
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

type Tab = 'detail' | 'approve' | 'reject';

function extractError(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const message = (err as { response?: { data?: { message?: string } } }).response?.data?.message;
    if (message) return message;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export default function AdminTinjauPage() {
  const params = useParams<{ submissionId: string }>();
  const router = useRouter();
  const id = params?.submissionId ?? '';

  const [submission, setSubmission] = useState<Awaited<ReturnType<typeof getSubmissionDetail>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('detail');
  const [submitting, setSubmitting] = useState(false);
  const [signedUrl, setSignedUrl] = useState<{ url: string; fileName: string } | null>(null);
  const [confirm, setConfirm] = useState<'approve' | 'reject' | null>(null);

  const [approveChecks, setApproveChecks] = useState({
    checkReadable: false,
    checkNameMatches: false,
    checkSubjectMatches: false,
  });
  const [rejectChecks, setRejectChecks] = useState({
    checkReadable: false,
    checkNameMatches: false,
    checkSubjectMatches: false,
  });
  const [adminNote, setAdminNote] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getSubmissionDetail(id);
      setSubmission(data);
    } catch (err: unknown) {
      setError(extractError(err, 'Gagal memuat detail pengajuan'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function viewDocument(doc: { id: string; fileName: string }) {
    setSignedUrl({ url: '', fileName: doc.fileName });
    try {
      const res = await getDocumentSignedUrl(id, doc.id);
      setSignedUrl({ url: res.url, fileName: doc.fileName });
    } catch {
      setSignedUrl({ url: '', fileName: doc.fileName });
    }
  }

  async function doApprove() {
    setConfirm(null);
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      const validated: ApproveSubmissionRequest = ApproveSubmissionRequestSchema.parse({ checks: approveChecks });
      await approveSubmission(id, validated);
      setSuccess('Pengajuan telah disetujui dan pengajar terverifikasi.');
      setTimeout(() => {
        void load();
        router.refresh();
      }, 800);
    } catch (err: unknown) {
      setError(extractError(err, 'Gagal menyetujui pengajuan'));
    } finally {
      setSubmitting(false);
    }
  }

  async function doReject() {
    setConfirm(null);
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      const validated: RejectSubmissionRequest = RejectSubmissionRequestSchema.parse({ adminNote, checks: rejectChecks });
      await rejectSubmission(id, validated);
      setSuccess('Pengajuan telah ditolak. Pengajar dapat memperbaiki dokumen.');
      setTimeout(() => {
        void load();
        router.refresh();
      }, 800);
    } catch (err: unknown) {
      setError(extractError(err, 'Gagal menolak pengajuan'));
    } finally {
      setSubmitting(false);
    }
  }

  const canReview = submission?.status === 'MENUNGGU_PENINJAUAN';
  const allApprove = approveChecks.checkReadable && approveChecks.checkNameMatches && approveChecks.checkSubjectMatches;
  const allReject = rejectChecks.checkReadable && rejectChecks.checkNameMatches && rejectChecks.checkSubjectMatches;
  const noteValid = adminNote.trim().length >= 10;

  if (loading) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold text-ink-deep mb-6">Tinjau Verifikasi</h1>
        <div className="flex gap-2">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-8 w-64" />
          ))}
        </div>
      </div>
    );
  }

  if (error && !submission) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <div className="bg-critical-bg border border-critical rounded-lg p-4">
          <p className="text-critical">{error}</p>
        </div>
        <div className="mt-6">
          <Link href={ROUTES.admin.verifikasi} className="px-4 py-2 bg-primary hover:bg-primary-deep text-on-primary rounded-md text-sm font-medium">
            Kembali ke antrean
          </Link>
        </div>
      </div>
    );
  }

  if (!submission) return null;
  const s = submission;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-ink-deep">Tinjau Verifikasi</h1>
          <p className="text-ink-soft mt-1">Tinjau dokumen dan keputusan verifikasi untuk {s.teacherName}.</p>
        </div>
        <Link href={ROUTES.admin.verifikasi} className="px-4 py-2 bg-surface border border-hairline rounded-md text-sm font-medium text-ink hover:bg-surface-soft">
          Kembali ke antrean
        </Link>
      </div>

      {success && (
        <div className="mb-6 bg-success-bg border border-success rounded-lg p-4">
          <p className="text-success font-medium">{success}</p>
        </div>
      )}
      {error && (
        <div className="mb-6 bg-critical-bg border border-critical rounded-lg p-4">
          <p className="text-critical font-medium">{error}</p>
        </div>
      )}

      <div className="mb-6 bg-surface border border-hairline rounded-lg shadow-sm p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h2 className="text-sm font-semibold text-ink-soft uppercase tracking-wider mb-2">Informasi Pengajar</h2>
            <p className="text-lg font-medium text-ink-deep mb-1">{s.teacherName}</p>
            <p className="text-sm text-ink-soft mb-1">{s.teacherEmail}</p>
          </div>
          <div>
            <h2 className="text-sm font-semibold text-ink-soft uppercase tracking-wider mb-2">Status Verifikasi</h2>
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold border ${STATUS_COLORS[s.status] || 'bg-surface-soft text-steel border-hairline'}`}>
              {STATUS_LABELS[s.status] || s.status}
            </span>
            <p className="text-sm text-ink-soft mt-2">Diajukan: {formatDateIndonesia(s.submittedAt)}</p>
            {s.reviewedAt && <p className="text-sm text-ink-soft">Ditinjau: {formatDateIndonesia(s.reviewedAt)}</p>}
          </div>
        </div>
      </div>

      <div className="mb-6 bg-surface border border-hairline rounded-lg shadow-sm">
        <h2 className="px-6 py-3 border-b border-hairline text-sm font-semibold text-ink bg-surface-soft">Dokumen Pengajuan</h2>
        <div className="p-6">
          {s.documents.length === 0 ? (
            <p className="text-ink-soft text-sm">Tidak ada dokumen yang diunggah.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {s.documents.map((doc) => (
                <div key={doc.id} className="flex items-center gap-3 p-3 border border-hairline rounded-md bg-surface-soft">
                  <div className="flex-shrink-0">
                    <span className="text-xs font-medium text-ink-soft uppercase">{doc.type}</span>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-ink-deep">{doc.fileName}</p>
                    <p className="text-xs text-ink-soft">{doc.mimeType} • {formatFileSize(doc.sizeBytes)}</p>
                  </div>
                  <button
                    onClick={() => void viewDocument({ id: doc.id, fileName: doc.fileName })}
                    className="px-3 py-1.5 bg-primary hover:bg-primary-deep text-on-primary rounded-md text-xs font-medium transition-colors"
                  >
                    Lihat
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mb-6 flex gap-2 border-b border-hairline">
        <button
          onClick={() => setActiveTab('detail')}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'detail' ? 'text-primary border-primary border-b-2' : 'text-ink-soft hover:text-ink border-transparent border-b-2'
          }`}
        >
          Detail
        </button>
        {canReview && (
          <button
            onClick={() => setActiveTab('approve')}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === 'approve' ? 'text-success border-success border-b-2' : 'text-ink-soft hover:text-ink border-transparent border-b-2'
            }`}
          >
            Setujui
          </button>
        )}
        {canReview && (
          <button
            onClick={() => setActiveTab('reject')}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === 'reject' ? 'text-critical border-critical border-b-2' : 'text-ink-soft hover:text-ink border-transparent border-b-2'
            }`}
          >
            Tolak
          </button>
        )}
        {!canReview && <span className="px-4 py-2 text-xs text-ink-soft">Sudah ditinjau sebelumnya</span>}
      </div>

      {activeTab === 'detail' && (
        <div className="bg-surface border border-hairline rounded-lg p-6">
          <h3 className="text-sm font-semibold text-ink mb-4">Ringkasan Pengajuan</h3>
          <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <dt className="text-ink-soft font-medium">Status</dt>
            <dd className="text-ink">{STATUS_LABELS[s.status] || s.status}</dd>
            <dt className="text-ink-soft font-medium">Jumlah Dokumen</dt>
            <dd className="text-ink">{s.documents.length}</dd>
            <dt className="text-ink-soft font-medium">Tanggal Diajukan</dt>
            <dd className="text-ink">{formatDateIndonesia(s.submittedAt)}</dd>
          </dl>
        </div>
      )}

      {activeTab === 'approve' && canReview && (
        <div className="bg-surface border border-success rounded-lg shadow-sm p-6">
          <h3 className="text-sm font-semibold text-success mb-4">Setujui Pengajuan Verifikasi</h3>
          <p className="text-sm text-ink-soft mb-6">Pastikan semua checklist di bawah tercentang sebelum menyetujui.</p>
          <div className="space-y-3 mb-6">
            {([
              ['checkReadable', 'Dokumen terbaca jelas'],
              ['checkNameMatches', 'Nama pada dokumen sesuai profil'],
              ['checkSubjectMatches', 'Kualifikasi sesuai mapel yang diajarkan'],
            ] as const).map(([key, label]) => (
              <label key={key} className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={approveChecks[key]}
                  onChange={(e) => setApproveChecks((prev) => ({ ...prev, [key]: e.target.checked }))}
                  className="w-4 h-4 text-success border-hairline rounded focus:ring-success"
                />
                <span className="text-sm text-ink">{label}</span>
              </label>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setConfirm('approve')}
            disabled={!allApprove || submitting}
            className="w-full px-4 py-3 bg-success hover:bg-success disabled:opacity-50 text-white rounded-md font-semibold transition-colors"
          >
            {submitting ? 'Memproses...' : 'Setujui Pengajuan'}
          </button>
          {!allApprove && !submitting && (
            <p className="text-xs text-attention mt-2">Semua checklist harus dicentang sebelum menyetujui.</p>
          )}
        </div>
      )}

      {activeTab === 'reject' && canReview && (
        <div className="bg-surface border border-critical rounded-lg shadow-sm p-6">
          <h3 className="text-sm font-semibold text-critical mb-4">Tolak Pengajuan Verifikasi</h3>
          <p className="text-sm text-ink-soft mb-6">Berikan alasan penolakan yang jelas agar pengajar dapat memperbaiki.</p>
          <div className="mb-4">
            <label className="block text-sm font-medium text-ink mb-2">Catatan Penolakan (minimal 10 karakter)</label>
            <textarea
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              rows={4}
              placeholder="Contoh: Foto ijazah buram, tidak bisa dibaca. Mohon unggah ulang."
              className="w-full px-3 py-2 border border-hairline rounded-md text-sm focus:ring-2 focus:ring-critical focus:border-critical outline-none"
            />
            <p className="text-xs text-ink-soft mt-1">{adminNote.length} karakter</p>
          </div>
          <div className="space-y-3 mb-6">
            {([
              ['checkReadable', 'Dokumen tidak terbaca jelas'],
              ['checkNameMatches', 'Nama tidak cocok'],
              ['checkSubjectMatches', 'Kualifikasi tidak sesuai mapel'],
            ] as const).map(([key, label]) => (
              <label key={key} className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rejectChecks[key]}
                  onChange={(e) => setRejectChecks((prev) => ({ ...prev, [key]: e.target.checked }))}
                  className="w-4 h-4 text-critical border-hairline rounded focus:ring-critical"
                />
                <span className="text-sm text-ink">{label}</span>
              </label>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setConfirm('reject')}
            disabled={!allReject || !noteValid || submitting}
            className="w-full px-4 py-3 bg-critical hover:bg-critical-strong disabled:opacity-50 text-white rounded-md font-semibold transition-colors"
          >
            {submitting ? 'Memproses...' : 'Tolak Pengajuan'}
          </button>
          {(!allReject || !noteValid) && !submitting && (
            <p className="text-xs text-critical mt-2">Catatan minimal 10 karakter dan semua checklist harus dicentang.</p>
          )}
        </div>
      )}

      {confirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-deep/40 backdrop-blur-sm" onClick={() => setConfirm(null)}>
          <div className="bg-surface rounded-xl shadow-lg p-6 max-w-md w-full mx-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-ink-deep mb-2">
              {confirm === 'approve' ? 'Konfirmasi Setujui' : 'Konfirmasi Tolak'}
            </h3>
            <p className="text-ink-soft mb-6">
              {confirm === 'approve'
                ? 'Yakin ingin menyetujui pengajuan verifikasi ini?'
                : 'Yakin ingin menolak pengajuan verifikasi ini?'}
            </p>
            <div className="flex gap-3">
              <button onClick={() => setConfirm(null)} className="flex-1 px-4 py-2 border border-hairline rounded-lg text-ink hover:bg-surface-soft">
                Batal
              </button>
              <button
                onClick={() => (confirm === 'approve' ? void doApprove() : void doReject())}
                disabled={submitting}
                className={`flex-1 px-4 py-2 text-white rounded-lg disabled:opacity-50 ${
                  confirm === 'approve' ? 'bg-success hover:bg-success' : 'bg-critical hover:bg-critical-strong'
                }`}
              >
                {confirm === 'approve' ? 'Ya, Setujui' : 'Ya, Tolak'}
              </button>
            </div>
          </div>
        </div>
      )}

      {signedUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-deep/40 backdrop-blur-sm" onClick={() => setSignedUrl(null)}>
          <div className="bg-surface rounded-xl shadow-lg p-6 max-w-lg w-full mx-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-ink-deep mb-4">Pratinjau Dokumen</h3>
            <p className="text-sm text-ink-soft mb-4">{signedUrl.fileName}</p>
            {signedUrl.url ? (
              <div className="flex gap-3">
                <a href={signedUrl.url} target="_blank" rel="noopener noreferrer" className="flex-1 px-4 py-3 bg-primary text-on-primary rounded-lg text-center font-medium hover:bg-primary-deep">
                  Buka Dokumen
                </a>
                <button onClick={() => setSignedUrl(null)} className="px-4 py-2 border border-hairline rounded-lg text-ink hover:bg-surface-soft">
                  Tutup
                </button>
              </div>
            ) : (
              <p className="text-sm text-critical-strong">Gagal memuat URL dokumen.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}