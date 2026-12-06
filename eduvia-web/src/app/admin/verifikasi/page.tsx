'use client';

import {
  ListVerificationQueueQuerySchema,
  type ListVerificationQueueQuery,
  type SubmissionListItem,
  type AdminSubmissionListResponse,
} from '@/lib/validations';
import { listSubmissions, formatDateIndonesia } from '@/services/verification.service';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState, useEffect, useCallback, Suspense } from 'react';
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

function VerificationQueueInner() {
  const searchParams = useSearchParams();
  const [query, setQuery] = useState<ListVerificationQueueQuery>({
    status: (searchParams.get('status') as ListVerificationQueueQuery['status']) || undefined,
    sort: (searchParams.get('sort') as ListVerificationQueueQuery['sort']) || 'submittedAt:asc',
    page: searchParams.get('page') || '1',
    limit: searchParams.get('limit') || '10',
  });

  const [data, setData] = useState<
    { submissions: SubmissionListItem[]; meta: AdminSubmissionListResponse['meta'] } | undefined
  >(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const statuses = ['MENUNGGU_PENINJAUAN', 'TERVERIFIKASI', 'PERLU_PERBAIKAN'];

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const validated = ListVerificationQueueQuerySchema.parse(query);
      const response = await listSubmissions(validated);
      setData({ submissions: response.data, meta: response.meta });
    } catch (err: unknown) {
      setError(
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message ||
              'Gagal memuat daftar pengajuan verifikasi'
          : 'Gagal memuat daftar pengajuan verifikasi',
      );
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    void load();
  }, [load]);

  function handleStatusChange(status: string | undefined) {
    setQuery((prev) => ({ ...prev, status: (status as ListVerificationQueueQuery['status']) || undefined, page: '1' }));
  }
  function handlePageChange(page: string) {
    setQuery((prev) => ({ ...prev, page }));
  }
  function handleSortChange(sort: string) {
    setQuery((prev) => ({ ...prev, sort: sort as ListVerificationQueueQuery['sort'], page: '1' }));
  }

  if (loading) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold text-ink-deep mb-6">Antrean Verifikasi Pengajar</h1>
        <div className="flex gap-2">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-8 w-48" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-critical-bg border border-critical rounded-lg">
        <h1 className="text-2xl font-bold text-critical mb-2">Antrean Verifikasi Pengajar</h1>
        <p className="text-critical">{error}</p>
      </div>
    );
  }

  const { submissions, meta } = data!;

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-ink-deep">Antrean Verifikasi Pengajar</h1>
          <p className="text-ink-soft mt-1">
            Kelola pengajuan verifikasi pengajar yang menunggu peninjauan admin.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 items-end mb-6">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-ink">Status:</label>
          <select
            value={query.status ?? ''}
            onChange={(e) => handleStatusChange(e.target.value || undefined)}
            className="px-3 py-2 border border-hairline rounded-md text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none bg-surface"
          >
            <option value="">Semua status</option>
            {statuses.map((s) => (
              <option key={s} value={s}>{STATUS_LABELS[s]}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-ink">Urutkan:</label>
          <select
            value={query.sort}
            onChange={(e) => handleSortChange(e.target.value)}
            className="px-3 py-2 border border-hairline rounded-md text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none bg-surface"
          >
            <option value="submittedAt:asc">Terlama dulu</option>
            <option value="submittedAt:desc">Terbaru dulu</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto border border-hairline rounded-lg shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-surface-soft border-b border-hairline">
              <th className="px-4 py-3 text-sm font-semibold text-ink">Nama Pengajar</th>
              <th className="px-4 py-3 text-sm font-semibold text-ink">Email</th>
              <th className="px-4 py-3 text-sm font-semibold text-ink">Dokumen</th>
              <th className="px-4 py-3 text-sm font-semibold text-ink">Status</th>
              <th className="px-4 py-3 text-sm font-semibold text-ink">Diajukan</th>
              <th className="px-4 py-3 text-sm font-semibold text-ink text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {submissions.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-ink-soft">
                  Tidak ada pengajuan verifikasi.
                </td>
              </tr>
            ) : (
              submissions.map((submission) => (
                <tr key={submission.id} className="hover:bg-surface-soft transition-colors">
                  <td className="px-4 py-3 text-sm text-ink">{submission.teacherName}</td>
                  <td className="px-4 py-3 text-sm text-ink-soft">{submission.teacherEmail}</td>
                  <td className="px-4 py-3 text-sm text-ink-soft">
                    {submission.documents.map((d) => d.type).join(', ').toLowerCase()}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${STATUS_COLORS[submission.status] || 'bg-surface-soft text-steel border-hairline'}`}>
                      {STATUS_LABELS[submission.status] || submission.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-ink-soft">{formatDateIndonesia(submission.submittedAt)}</td>
                  <td className="px-4 py-3 text-sm text-right">
                    <Link
                      href={ROUTES.admin.tinjau(submission.id)}
                      className="px-3 py-1.5 bg-primary hover:bg-primary-deep text-on-primary rounded-md text-xs font-medium transition-colors"
                    >
                      Tinjau
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {meta.total > 0 && (
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-sm text-ink-soft">
            Menampilkan{' '}
            <span className="font-medium text-ink">{(meta.page - 1) * meta.limit + 1}</span> -{' '}
            <span className="font-medium text-ink">{Math.min(meta.page * meta.limit, meta.total)}</span> dari{' '}
            <span className="font-medium text-ink">{meta.total}</span> data
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handlePageChange(String(Math.max(1, meta.page - 1)))}
              disabled={meta.page <= 1}
              className="px-3 py-1.5 border border-hairline rounded-md text-sm font-medium text-ink disabled:opacity-50 hover:bg-surface-soft"
            >
              Sebelumnya
            </button>
            <span className="text-sm text-ink-soft">
              Halaman {meta.page} dari {Math.ceil(meta.total / meta.limit)}
            </span>
            <button
              onClick={() => handlePageChange(String(Math.min(Math.ceil(meta.total / meta.limit), meta.page + 1)))}
              disabled={meta.page >= Math.ceil(meta.total / meta.limit)}
              className="px-3 py-1.5 border border-hairline rounded-md text-sm font-medium text-ink disabled:opacity-50 hover:bg-surface-soft"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminVerifikasiPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-ink-soft">Memuat antrean...</div>}>
      <VerificationQueueInner />
    </Suspense>
  );
}