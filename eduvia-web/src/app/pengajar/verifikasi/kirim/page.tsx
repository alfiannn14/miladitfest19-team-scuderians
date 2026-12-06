'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/session';
import { me as meApi } from '@/services/auth.service';
import { resubmitVerification } from '@/services/verification.service';
import { validateFile } from '@/lib/validations';
import { ROUTES } from '@/lib/routes';

export default function PengajarVerifikasiKirimPage() {
  const router = useRouter();
  const { user } = useSession();
  const [ijazah, setIjazah] = useState<File | null>(null);
  const [sertifikat, setSertifikat] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const status = user?.teacherProfile?.verificationStatus ?? '';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!ijazah) {
      setError('Ijazah wajib diunggah.');
      return;
    }
    for (const file of [ijazah, ...sertifikat]) {
      const v = validateFile(file);
      if (!v.valid) {
        setError(v.error ?? 'File tidak valid');
        return;
      }
    }

    const formData = new FormData();
    formData.append('ijazah', ijazah);
    for (const file of sertifikat) formData.append('sertifikat', file);

    setUploading(true);
    try {
      await resubmitVerification(formData);
      await meApi();
      setSuccess(true);
      router.push(ROUTES.pengajar.verifikasi);
    } catch (err: unknown) {
      const code =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { code?: string; message?: string } } }).response?.data
          : undefined;
      const messages: Record<string, string> = {
        SUBMISSION_ALREADY_PENDING: 'Masih ada pengajuan yang menunggu peninjauan.',
        ALREADY_VERIFIED: 'Profil sudah terverifikasi.',
        IJAZAH_REQUIRED: 'Ijazah wajib diunggah.',
        FILE_TOO_LARGE: 'File melebihi batas 5 MB.',
        UNSUPPORTED_FILE_TYPE: 'File harus berupa PDF atau JPG.',
      };
      setError(messages[code?.code ?? ''] || code?.message || 'Gagal mengirim pengajuan.');
    } finally {
      setUploading(false);
    }
  }

  if (status && status !== 'PERLU_PERBAIKAN') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="border border-dashed border-hairline rounded-lg p-8 text-center">
          <p className="text-sm text-ink-soft mb-4">
            Pengajuan hanya dapat dikirim saat status Perlu Perbaikan.
          </p>
          <Link href={ROUTES.pengajar.verifikasi} className="inline-block px-5 py-2.5 bg-primary text-on-primary rounded-full text-sm font-medium hover:bg-primary-deep transition-colors">
            Kembali ke status verifikasi
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="mb-6">
        <Link href={ROUTES.pengajar.verifikasi} className="text-sm text-primary hover:underline">
          ← Kembali ke status verifikasi
        </Link>
        <h1 className="text-[28px] font-semibold text-ink-deep mt-3">Dokumen Kualifikasi</h1>
        <p className="text-ink-soft mt-1">
          Unggah ijazah (wajib, tepat satu) dan sertifikat (opsional, maksimal 5 file).
          PDF atau JPG, maksimal 5 MB per file.
        </p>
      </div>

      {error && (
        <div className="mb-4 px-4 py-3 rounded-md border bg-critical-bg border-critical text-sm text-critical">{error}</div>
      )}
      {success && (
        <div className="mb-4 px-4 py-3 rounded-md border bg-success-bg border-success text-sm text-success">
          Dokumen berhasil dikirim.
        </div>
      )}

      <form onSubmit={handleSubmit} className="border border-hairline rounded-lg p-5 space-y-4">
        <div>
          <label className="block text-sm font-medium text-ink mb-1">
            Ijazah <span className="text-critical">*</span>
          </label>
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg"
            onChange={(e) => setIjazah(e.target.files?.[0] ?? null)}
            className="block w-full text-sm text-ink file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-on-primary hover:file:bg-primary-deep"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink mb-1">Sertifikat</label>
          <p className="text-xs text-disabled-text mb-1">Maksimal 5 file</p>
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg"
            multiple
            onChange={(e) => setSertifikat(Array.from(e.target.files ?? []).slice(0, 5))}
            className="block w-full text-sm text-ink file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-on-primary hover:file:bg-primary-deep"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={uploading}
            className="px-5 py-2.5 bg-primary text-on-primary rounded-full text-sm font-medium hover:bg-primary-deep transition-colors disabled:opacity-50"
          >
            {uploading ? 'Mengirim...' : 'Kirim untuk Ditinjau'}
          </button>
        </div>
      </form>
    </div>
  );
}