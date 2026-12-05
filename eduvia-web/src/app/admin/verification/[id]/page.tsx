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
import { useRouter } from 'next/navigation';
import Skeleton from '@/components/ui/skeleton';

const STATUS_LABELS: Record<string, string> = {
  MENUNGGU_PENINJAUAN: 'Menunggu Peninjauan',
  TERVERIFIKASI: 'Terverifikasi',
  DITOLAK: 'Ditolak',
  PERLU_PERBAIKAN: 'Perlu Perbaikan',
};

const STATUS_COLORS: Record<string, string> = {
  MENUNGGU_PENINJAUAN: 'bg-amber-100 text-amber-800 border-amber-200',
  TERVERIFIKASI: 'bg-green-100 text-green-800 border-green-200',
  DITOLAK: 'bg-red-100 text-red-800 border-red-200',
  PERLU_PERBAIKAN: 'bg-orange-100 text-orange-800 border-orange-200',
};

type Tab = 'detail' | 'approve' | 'reject';

export default function VerificationDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const router = useRouter();

  const id = params.id;

  const [submission, setSubmission] = useState<
    | {
        id: string;
        teacherProfileId: string;
        teacherName: string;
        teacherEmail: string;
        status: string;
        submittedAt: string;
        reviewerId: string | null;
        reviewedAt: string | null;
        verifiedAt: string | null;
        documents: Array<{
          id: string;
          type: string;
          fileName: string;
          mimeType: string;
          sizeBytes: number;
        }>;
      }
    | undefined
  >(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('detail');
  const [submitting, setSubmitting] = useState(false);
  const [signedUrlModal, setSignedUrlModal] = useState<{
    open: boolean;
    url: string | null;
    fileName: string;
  } | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    type: 'approve' | 'reject';
    open: boolean;
  } | null>(null);

  /* ---- Form state ---- */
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
      setError(
        err &&
          typeof err === 'object' &&
          'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response
              ?.data?.message ||
            'Gagal memuat detail pengajuan'
          : 'Gagal memuat detail pengajuan',
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      await load();
      if (!cancelled) setLoading(false);
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [load]);

  async function handleViewDocument(doc: { id: string; fileName: string }) {
    setSignedUrlModal({ open: true, url: null, fileName: doc.fileName });
    try {
      const signedUrl = await getDocumentSignedUrl(id, doc.id);
      setSignedUrlModal((prev) =>
        prev ? { ...prev, url: signedUrl.url } : prev,
      );
    } catch {
      setSignedUrlModal((prev) =>
        prev ? { ...prev, url: null } : prev,
      );
    }
  }

  function handleConfirmApprove() {
    setConfirmAction(null);
    void handleApprove(undefined as unknown as React.FormEvent);
  }

  function handleConfirmReject() {
    setConfirmAction(null);
    void handleReject(undefined as unknown as React.FormEvent);
  }

  async function handleApprove(e?: React.FormEvent | undefined) {
    if (e) e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);

    try {
      const validated: ApproveSubmissionRequest =
        ApproveSubmissionRequestSchema.parse({ checks: approveChecks });
      await approveSubmission(id, validated);
      setSuccess('Pengajuan telah disetujui dan pengajar terverifikasi.');
      setSubmitting(false);
      // Refresh data after short delay
      setTimeout(() => {
        load();
        router.refresh();
      }, 800);
    } catch (err: unknown) {
      setSubmitting(false);
      setError(
        err &&
          typeof err === 'object' &&
          'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response
              ?.data?.message ||
            'Gagal menyetujui pengajuan'
          : 'Gagal menyetujui pengajuan',
      );
    }
  }

  async function handleReject(e?: React.FormEvent | undefined) {
    if (e) e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);

    try {
      const validated: RejectSubmissionRequest =
        RejectSubmissionRequestSchema.parse({
          adminNote,
          checks: rejectChecks,
        });
      await rejectSubmission(id, validated);
      setSuccess('Pengajuan telah ditolak. Pengajar akan mendapat notifikasi.');
      setSubmitting(false);
      setTimeout(() => {
        load();
        router.refresh();
      }, 800);
    } catch (err: unknown) {
      setSubmitting(false);
      setError(
        err &&
          typeof err === 'object' &&
          'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response
              ?.data?.message ||
            'Gagal menolak pengajuan'
          : 'Gagal menolak pengajuan',
      );
    }
  }

  const canReview = submission?.status === 'MENUNGGU_PENINJAUAN';
  const allApproveChecks =
    approveChecks.checkReadable &&
    approveChecks.checkNameMatches &&
    approveChecks.checkSubjectMatches;
  const allRejectChecks =
    rejectChecks.checkReadable &&
    rejectChecks.checkNameMatches &&
    rejectChecks.checkSubjectMatches;

  if (loading) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">
          Detail Verifikasi Pengajar
        </h1>
        <div className="flex gap-2">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-8 w-64" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">
          Detail Verifikasi Pengajar
        </h1>
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-700">{error}</p>
        </div>
        <div className="mt-6">
          <Link
            href="/admin/verification"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm font-medium"
          >
            Kembali ke antrean
          </Link>
        </div>
      </div>
    );
  }

  const s = submission!;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Detail Verifikasi Pengajar
          </h1>
          <p className="text-gray-600 mt-1">
            Tinjau dokumen dan keputusan verifikasi untuk {s.teacherName}.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/admin/verification"
            className="px-4 py-2 bg-white border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Kembali ke antrean
          </Link>
        </div>
      </div>

      {/* Success / Error notifications */}
      {success && (
        <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4">
          <p className="text-green-700 font-medium">{success}</p>
        </div>
      )}
      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-700 font-medium">{error}</p>
        </div>
      )}

      {/* Info card */}
      <div className="mb-6 bg-white border border-gray-200 rounded-lg shadow-sm p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">
              Informasi Pengajar
            </h2>
            <p className="text-lg font-medium text-gray-900 mb-1">
              {s.teacherName}
            </p>
            <p className="text-sm text-gray-600 mb-1">{s.teacherEmail}</p>
            <p className="text-sm text-gray-600 mb-1">
              ID Profile: {s.teacherProfileId}
            </p>
          </div>
          <div>
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">
              Status Verifikasi
            </h2>
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold border ${STATUS_COLORS[s.status] || 'bg-gray-100 text-gray-800 border-gray-200'}`}>
              {STATUS_LABELS[s.status] || s.status}
            </span>
            <p className="text-sm text-gray-600 mt-2">
              Diajukan:{' '}
              {formatDateIndonesia(s.submittedAt)}
            </p>
            {s.reviewedAt && (
              <p className="text-sm text-gray-600">
                Ditinjau: {formatDateIndonesia(s.reviewedAt)}
              </p>
            )}
            {s.verifiedAt && (
              <p className="text-sm text-gray-600">
                Diverifikasi: {formatDateIndonesia(s.verifiedAt)}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Dokumen */}
      <div className="mb-6 bg-white border border-gray-200 rounded-lg shadow-sm">
        <h2 className="px-6 py-3 border-b border-gray-200 text-sm font-semibold text-gray-700 bg-gray-50">
          Dokumen Pengajuan
        </h2>
        <div className="p-6">
          {s.documents.length === 0 ? (
            <p className="text-gray-500 text-sm">Tidak ada dokumen yang diunggah.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {s.documents.map((doc: { id: string; type: string; fileName: string; mimeType: string; sizeBytes: number }) => (
                <div
                  key={doc.id}
                  className="flex items-center gap-3 p-3 border border-gray-200 rounded-md bg-gray-50"
                >
                  <div className="flex-shrink-0">
                    <span className="text-xs font-medium text-gray-500 uppercase">
                      {doc.type}
                    </span>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">
                      {doc.fileName}
                    </p>
                    <p className="text-xs text-gray-500">
                      {doc.mimeType} • {formatFileSize(doc.sizeBytes)}
                    </p>
                  </div>
                  <button
                    onClick={() => handleViewDocument({ id: doc.id, fileName: doc.fileName })}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-xs font-medium transition-colors"
                  >
                    Lihat
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Tabs: Detail / Approve / Reject */}
      <div className="mb-6 flex gap-2 border-b border-gray-200">
        <button
          onClick={() => setActiveTab('detail')}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'detail'
              ? 'text-blue-600 border-blue-600 border-b-2'
              : 'text-gray-600 hover:text-gray-900 border-transparent border-b-2'
          }`}
        >
          Detail
        </button>
        {canReview && (
          <button
            onClick={() => setActiveTab('approve')}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === 'approve'
                ? 'text-green-600 border-green-600 border-b-2'
                : 'text-gray-600 hover:text-gray-900 border-transparent border-b-2'
            }`}
          >
            Setujui
          </button>
        )}
        {canReview && (
          <button
            onClick={() => setActiveTab('reject')}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === 'reject'
                ? 'text-red-600 border-red-600 border-b-2'
                : 'text-gray-600 hover:text-gray-900 border-transparent border-b-2'
            }`}
          >
            Tolak
          </button>
        )}
        {!canReview && (
          <span className="px-4 py-2 text-xs text-gray-500">
            Sudah ditinjau sebelumnya
          </span>
        )}
      </div>

      {/* Detail Tab */}
      {activeTab === 'detail' && (
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">
            Ringkasan Pengajuan
          </h3>
          <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <dt className="text-gray-500 font-medium">Status</dt>
            <dd className="text-gray-900">
              {STATUS_LABELS[s.status] || s.status}
            </dd>
            <dt className="text-gray-500 font-medium">Reviewer</dt>
            <dd className="text-gray-900">
              {s.reviewerId || '-'}
            </dd>
            <dt className="text-gray-500 font-medium">Jumlah Dokumen</dt>
            <dd className="text-gray-900">{s.documents.length}</dd>
            <dt className="text-gray-500 font-medium">Tanggal Diajukan</dt>
            <dd className="text-gray-900">{formatDateIndonesia(s.submittedAt)}</dd>
          </dl>
        </div>
      )}

      {/* Approve Tab */}
      {activeTab === 'approve' && canReview && (
        <div className="bg-white border border-green-200 rounded-lg shadow-sm p-6">
          <h3 className="text-sm font-semibold text-green-800 mb-4 flex items-center gap-2">
            <span>✓</span> Setujui Pengajuan Verifikasi
          </h3>
          <p className="text-sm text-gray-600 mb-6">
            Pastikan semua checklist di bawah tercentang sebelum menyetujui.
          </p>
          <form className="space-y-4">
            <div className="space-y-3">
              <label className="flex items-center gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={approveChecks.checkReadable}
                  onChange={(e) =>
                    setApproveChecks((prev) => ({ ...prev, checkReadable: e.target.checked }))
                  }
                  className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                />
                <span className="text-sm text-gray-700 group-hover:text-gray-900">
                  Dokumen readable dan jelas (checkReadable)
                </span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={approveChecks.checkNameMatches}
                  onChange={(e) =>
                    setApproveChecks((prev) => ({ ...prev, checkNameMatches: e.target.checked }))
                  }
                  className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                />
                <span className="text-sm text-gray-700 group-hover:text-gray-900">
                  Nama pada dokumen cocok dengan data pengguna (checkNameMatches)
                </span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={approveChecks.checkSubjectMatches}
                  onChange={(e) =>
                    setApproveChecks((prev) => ({ ...prev, checkSubjectMatches: e.target.checked }))
                  }
                  className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                />
                <span className="text-sm text-gray-700 group-hover:text-gray-900">
                  Subjek/mata pelajaran cocok dengan profil pengajar (checkSubjectMatches)
                </span>
              </label>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                setConfirmAction({ type: 'approve', open: true });
              }}
              disabled={!allApproveChecks || submitting}
              className="w-full px-4 py-3 bg-green-600 hover:bg-green-700 disabled:bg-green-300 text-white rounded-md font-semibold transition-colors flex items-center justify-center gap-2"
            >
              {submitting ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Memproses...
                </span>
              ) : (
                'Setujui Pengajuan'
              )}
            </button>
            {!allApproveChecks && !submitting && (
              <p className="text-xs text-amber-600 mt-2">
                Semua checklist harus dicentang sebelum menyetujui.
              </p>
            )}
          </form>
        </div>
      )}

      {/* Reject Tab */}
      {activeTab === 'reject' && canReview && (
        <div className="bg-white border border-red-200 rounded-lg shadow-sm p-6">
          <h3 className="text-sm font-semibold text-red-800 mb-4 flex items-center gap-2">
            <span>⚠</span> Tolak Pengajuan Verifikasi
          </h3>
          <p className="text-sm text-gray-600 mb-6">
            Berikan alasan penolakan yang cukup detail agar pengajar dapat memperbaiki.
          </p>
          <form className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Catatan Penolakan (minimal 10 karakter)
              </label>
              <textarea
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none"
                placeholder="Contoh: Foto ijazah buram, tidak bisa dibaca. Mohon unggah ulang."
              ></textarea>
              <p className="text-xs text-gray-500 mt-1">
                {adminNote.length} karakter
              </p>
            </div>
            <div className="space-y-3">
              <label className="flex items-center gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={rejectChecks.checkReadable}
                  onChange={(e) =>
                    setRejectChecks((prev) => ({ ...prev, checkReadable: e.target.checked }))
                  }
                  className="w-4 h-4 text-red-600 border-gray-300 rounded focus:ring-red-500"
                />
                <span className="text-sm text-gray-700 group-hover:text-gray-900">
                  Dokumen tidak readable (checkReadable)
                </span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={rejectChecks.checkNameMatches}
                  onChange={(e) =>
                    setRejectChecks((prev) => ({ ...prev, checkNameMatches: e.target.checked }))
                  }
                  className="w-4 h-4 text-red-600 border-gray-300 rounded focus:ring-red-500"
                />
                <span className="text-sm text-gray-700 group-hover:text-gray-900">
                  Nama tidak cocok (checkNameMatches)
                </span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={rejectChecks.checkSubjectMatches}
                  onChange={(e) =>
                    setRejectChecks((prev) => ({ ...prev, checkSubjectMatches: e.target.checked }))
                  }
                  className="w-4 h-4 text-red-600 border-gray-300 rounded focus:ring-red-500"
                />
                <span className="text-sm text-gray-700 group-hover:text-gray-900">
                  Subjek tidak cocok (checkSubjectMatches)
                </span>
              </label>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                setConfirmAction({ type: 'reject', open: true });
              }}
              disabled={
                !allRejectChecks ||
                adminNote.trim().length < 10 ||
                submitting
              }
              className="w-full px-4 py-3 bg-red-600 hover:bg-red-700 disabled:bg-red-300 text-white rounded-md font-semibold transition-colors flex items-center justify-center gap-2"
            >
              {submitting ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Memproses...
                </span>
              ) : (
                'Tolak Pengajuan'
              )}
            </button>
            <p className="text-xs text-red-600 mt-2">
              Catatan penolakan minimal 10 karakter dan semua checklist harus dicentang.
            </p>
          </form>
        </div>
      )}

      {/* Confirmation Modal — Approve */}
      {confirmAction?.type === 'approve' && confirmAction.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => setConfirmAction(null)}>
          <div className="bg-white rounded-xl shadow-lg p-6 max-w-md w-full mx-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-green-800 mb-2">Konfirmasi Setujui</h3>
            <p className="text-gray-600 mb-6">
              Yakin ingin menyetujui pengajuan verifikasi ini? Pengajar akan dapat login setelah disetujui.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmAction(null)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                Batal
              </button>
              <button
                onClick={handleConfirmApprove}
                disabled={submitting}
                className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg disabled:opacity-50"
              >
                Ya, Setujui
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal — Reject */}
      {confirmAction?.type === 'reject' && confirmAction.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => setConfirmAction(null)}>
          <div className="bg-white rounded-xl shadow-lg p-6 max-w-md w-full mx-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-red-800 mb-2">Konfirmasi Tolak</h3>
            <p className="text-gray-600 mb-6">
              Yakin ingin menolak pengajuan verifikasi ini? Pengajar akan perlu memperbaiki dokumen.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmAction(null)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                Batal
              </button>
              <button
                onClick={handleConfirmReject}
                disabled={submitting}
                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg disabled:opacity-50"
              >
                Ya, Tolak
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Signed URL Preview Modal */}
      {signedUrlModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => setSignedUrlModal(null)}>
          <div className="bg-white rounded-xl shadow-lg p-6 max-w-lg w-full mx-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-ink-deep mb-4">Pratinjau Dokumen</h3>
            <p className="text-sm text-gray-600 mb-4">{signedUrlModal.fileName}</p>
            {signedUrlModal.url ? (
              <div className="flex gap-3">
                <a
                  href={signedUrlModal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 px-4 py-3 bg-primary text-white rounded-lg text-center font-medium hover:bg-primary-deep"
                >
                  Buka Dokumen
                </a>
                <button
                  onClick={() => setSignedUrlModal(null)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                >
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
