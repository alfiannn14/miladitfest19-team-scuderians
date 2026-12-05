'use client';

import { useSession } from '@/lib/session';
import { me as meApi } from '@/services/auth.service';
import {
  formatDateIndonesia,
  formatFileSize,
  resubmitVerification,
} from '@/services/verification.service';
import { validateFile } from '@/lib/validations';
import Link from 'next/link';
import { AccountMenu } from '@/components/AccountMenu';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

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

export default function VerificationStatusPage() {
  const { user, loading } = useSession();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState(false);

  useEffect(() => {
    if (!loading && (!user?.user || user.user.role !== 'PENGAJAR')) {
      router.push('/');
    }
  }, [loading, user, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <div className="text-center">
          <p className="text-ink text-sm">Memuat status verifikasi...</p>
        </div>
      </div>
    );
  }

  if (!user?.user || user.user.role !== 'PENGAJAR') {
    return null;
  }

  const submission = user.verificationSubmission;
  const profileStatus = user.teacherProfile?.verificationStatus;
  const eligible = !submission || submission.status === 'PERLU_PERBAIKAN';

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError(null);
    setUploadSuccess(false);
    setError(null);

    const form = e.currentTarget as HTMLFormElement;
    const ijazah = form.elements.namedItem('ijazah') as HTMLInputElement | null;
    const sertifikatInput = form.elements.namedItem('sertifikat') as
      | HTMLInputElement
      | null;

    const files: File[] = [];
    if (ijazah?.files?.[0]) files.push(ijazah.files[0]);
    if (sertifikatInput?.files) {
      for (const f of Array.from(sertifikatInput.files)) files.push(f);
    }

    for (const f of files) {
      const v = validateFile(f);
      if (!v.valid) {
        setUploadError(v.error ?? 'File tidak valid');
        return;
      }
    }

    if (!ijazah?.files?.[0]) {
      setUploadError('Ijazah wajib diunggah');
      return;
    }

    const formData = new FormData();
    formData.append('ijazah', ijazah.files![0]);
    if (sertifikatInput?.files) {
      for (const f of Array.from(sertifikatInput.files)) {
        formData.append('sertifikat', f);
      }
    }

    setIsUploading(true);
    try {
      await resubmitVerification(formData);
      await meApi(); // segarkan sesi agar submission baru muncul
      setUploadSuccess(true);
      setIsUploading(false);
      (form as HTMLFormElement).reset();
    } catch (err: unknown) {
      setIsUploading(false);
      const msg =
        err &&
        typeof err === 'object' &&
        'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response
              ?.data?.message ||
            'Gagal mengunggah ulang dokumen'
          : 'Gagal mengunggah ulang dokumen';
      setUploadError(msg);
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink font-sans">
      <nav className="sticky top-0 z-40 border-b border-hairline bg-canvas/95 backdrop-blur">
        <div className="max-w-[1280px] mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-xl font-bold text-ink-deep tracking-tight">EduVia</span>
          </Link>
          <div className="hidden md:flex items-center gap-6 text-sm font-medium">
            <Link href="/" className="text-primary hover:text-primary-deep">Beranda</Link>
            <Link href="/tutor/search" className="text-primary hover:text-primary-deep">Cari Tutor</Link>
            <Link href="/akun/verifikasi" className="text-primary hover:text-primary-deep">Status Verifikasi</Link>
            <Link href="/orders" className="text-ink hover:text-primary">Pesanan</Link>
            <Link href="/chat" className="text-ink hover:text-primary">Chat</Link>
            <Link href="/profile" className="text-ink hover:text-primary">Profil</Link>
          </div>
          <AccountMenu />
        </div>
      </nav>

      <div className="max-w-3xl mx-auto px-4 py-10">
        <div className="mb-8">
          <h1 className="text-[28px] font-semibold text-ink-deep mb-2">Status Verifikasi Pengajar</h1>
          <p className="text-charcoal text-sm">Pantau pengajuan verifikasi akun pengajar Anda.</p>
        </div>

        <div className="surface-soft rounded-card border border-hairline p-6 mb-6 shadow-sm">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h2 className="text-lg font-semibold text-ink-deep mb-1">Verifikasi Akun Pengajar</h2>
              <p className="text-sm text-charcoal">
                Status: <span className="font-medium text-ink">{profileStatus ?? '-'}</span>
              </p>
            </div>
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${STATUS_COLORS[profileStatus ?? ''] || 'bg-gray-100 text-gray-800 border-gray-200'}`}>
              {STATUS_LABELS[profileStatus ?? ''] ?? '-'}
            </span>
          </div>

          {submission ? (
            <>
              <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-hairline-soft">
                <div className="flex flex-col gap-1">
                  <dt className="text-xs text-disabled-text uppercase">Diajukan pada</dt>
                  <dd className="text-sm text-ink">{formatDateIndonesia(submission.submittedAt)}</dd>
                </div>
                <div className="flex flex-col gap-1">
                  <dt className="text-xs text-disabled-text uppercase">Ditinjau pada</dt>
                  <dd className="text-sm text-ink">{submission.reviewedAt ? formatDateIndonesia(submission.reviewedAt) : '-'}</dd>
                </div>
              </dl>

              {submission.adminNote && (
                <div className="mt-4 p-4 rounded-md bg-amber-50 border border-amber-200">
                  <h3 className="text-sm font-semibold text-amber-900 mb-1">Catatan admin</h3>
                  <p className="text-sm text-amber-800">{submission.adminNote}</p>
                </div>
              )}

              <div className="mt-4">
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
                        <span className="text-xs text-disabled-text">Diunggah</span>
                      </li>
                    ))
                  ) : (
                    <p className="text-sm text-disabled-text">Belum ada dokumen yang tercatat.</p>
                  )}
                </ul>
              </div>
            </>
          ) : (
            <div className="pt-4 text-center">
              <p className="text-sm text-charcoal">Belum ada pengajuan verifikasi yang dikirimkan.</p>
            </div>
          )}
        </div>

        {/* Form unggah ulang */}
        {eligible && profileStatus !== 'TERVERIFIKASI' && (
          <div className="surface-soft rounded-card border border-hairline p-6 shadow-sm">
            <h3 className="text-sm font-semibold text-ink-deep mb-3">
              {submission && submission.status === 'PERLU_PERBAIKAN'
                ? 'Unggah ulang dokumen'
                : 'Ajukan verifikasi'}
            </h3>
            <p className="text-sm text-charcoal mb-4">
              Unggah ijazah (wajib) dan sertifikat (maksimal 5 file, PDF atau JPG, maksimal 5 MB
              per file).
            </p>

            {uploadError && (
              <div className="mb-4 p-3 rounded-md bg-red-50 border border-red-200 text-sm text-red-800">
                {uploadError}
              </div>
            )}
            {uploadSuccess && (
              <div className="mb-4 p-3 rounded-md bg-green-50 border border-green-200 text-sm text-green-800">
                Dokumen berhasil diunggah. Pengajuan baru telah masuk antrean admin dan status
                diperbarui menjadi Menunggu Peninjauan.
              </div>
            )}

            <form onSubmit={handleUpload} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-ink mb-1">
                  Ijazah <span className="text-red-600">*</span>
                </label>
                <input
                  type="file"
                  name="ijazah"
                  accept=".pdf,.jpg,.jpeg"
                  className="block w-full text-sm text-ink file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-on-primary hover:file:bg-primary-deep"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-ink mb-1">Sertifikat</label>
                <p className="text-xs text-disabled-text mb-1">Maksimal 5 file</p>
                <input
                  type="file"
                  name="sertifikat"
                  accept=".pdf,.jpg,.jpeg"
                  multiple
                  className="block w-full text-sm text-ink file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-on-primary hover:file:bg-primary-deep"
                />
              </div>
              <button
                type="submit"
                disabled={isUploading}
                className={`w-full py-2.5 rounded-md text-sm font-medium transition-colors ${
                  isUploading
                    ? 'bg-gray-300 text-gray-600 cursor-not-allowed'
                    : 'bg-primary text-on-primary hover:bg-primary-deep'
                }`}
              >
                {isUploading ? 'Mengunggah...' : 'Unggah Dokumen'}
              </button>
              <p className="text-xs text-disabled-text">
                Setelah berhasil, status akan berubah menjadi Menunggu Peninjauan dan pengajuan
                baru akan muncul di antrean admin.
              </p>
            </form>
          </div>
        )}

        {error && (
          <div className="mt-4 p-4 rounded-md bg-red-50 border border-red-200 text-sm text-red-800">
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
