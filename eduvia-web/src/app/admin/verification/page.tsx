'use client';

import {
  ListVerificationQueueQuerySchema,
  type ListVerificationQueueQuery,
  type SubmissionListItem,
  type AdminSubmissionListResponse,
} from '@/lib/validations';
import {
  listSubmissions,
  formatDateIndonesia,
} from '@/services/verification.service';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState, useEffect, useCallback } from 'react';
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

export default function VerificationQueuePage() {
  const searchParams = useSearchParams();
  const [query, setQuery] = useState<ListVerificationQueueQuery>({
    status: (searchParams.get('status') as ListVerificationQueueQuery['status']) || undefined,
    sort: (searchParams.get('sort') as ListVerificationQueueQuery['sort']) || 'submittedAt:asc',
    page: searchParams.get('page') || '1',
    limit: searchParams.get('limit') || '10',
  });

  const [data, setData] = useState<
    | { submissions: SubmissionListItem[]; meta: AdminSubmissionListResponse['meta'] }
    | undefined
  >(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const statuses = [
    'MENUNGGU_PENINJAUAN',
    'TERVERIFIKASI',
    'DITOLAK',
    'PERLU_PERBAIKAN',
  ];

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const validated = ListVerificationQueueQuerySchema.parse(query);
      const response = await listSubmissions(validated);
      setData({
        submissions: response.data,
        meta: response.meta,
      });
    } catch (err: unknown) {
      setError(
        err &&
          typeof err === 'object' &&
          'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response
              ?.data?.message ||
            'Gagal memuat daftar pengajuan verifikasi'
          : 'Gagal memuat daftar pengajuan verifikasi',
      );
    } finally {
      setLoading(false);
    }
  }, [query]);

  // Initial load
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
  }, [query, load]);

  function handleStatusChange(status: string | undefined) {
    setQuery((prev: ListVerificationQueueQuery) => ({
      ...prev,
      status: (status as ListVerificationQueueQuery['status']) || undefined,
      page: '1',
    }));
  }

  function handlePageChange(page: string) {
    setQuery((prev: ListVerificationQueueQuery) => ({ ...prev, page }));
  }

  function handleSortChange(sort: string) {
    setQuery((prev: ListVerificationQueueQuery) => ({
      ...prev,
      sort: sort as ListVerificationQueueQuery['sort'],
      page: '1',
    }));
  }

  if (loading) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">
          Antrean Verifikasi Pengajar
        </h1>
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
      <div className="p-6 bg-red-50 border border-red-200 rounded-lg">
        <h1 className="text-2xl font-bold text-red-900 mb-2">
          Antrean Verifikasi Pengajar
        </h1>
        <p className="text-red-700">{error}</p>
      </div>
    );
  }

  const { submissions, meta } = data!;

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Antrean Verifikasi Pengajar
          </h1>
          <p className="text-gray-600 mt-1">
            Kelola pengajuan verifikasi pengajar yang menunggu peninjauan admin.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/verification" className="px-4 py-2 bg-white border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50">
            Segarkan
          </Link>
        </div>
      </div>

      {/* Filter & Sort */}
      <div className="flex flex-wrap gap-3 items-end mb-6">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-700">
            Status:
          </label>
          <select
            value={query.status ?? ''}
            onChange={(e) =>
              handleStatusChange(e.target.value || undefined)
            }
            className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white"
          >
            <option value="">Semua status</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-700">
            Urutkan:
          </label>
          <select
            value={query.sort}
            onChange={(e) => handleSortChange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white"
          >
            <option value="submittedAt:asc">Terlama dulu</option>
            <option value="submittedAt:desc">Terbaru dulu</option>
          </select>
        </div>
      </div>

      {/* Tabel daftar pengajuan */}
      <div className="overflow-hidden border border-gray-200 rounded-lg shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="px-4 py-3 text-sm font-semibold text-gray-700">
                Nama Pengajar
              </th>
              <th className="px-4 py-3 text-sm font-semibold text-gray-700">
                Email
              </th>
              <th className="px-4 py-3 text-sm font-semibold text-gray-700">
                Dokumen
              </th>
              <th className="px-4 py-3 text-sm font-semibold text-gray-700">
                Status
              </th>
              <th className="px-4 py-3 text-sm font-semibold text-gray-700">
                Diajukan
              </th>
              <th className="px-4 py-3 text-sm font-semibold text-gray-700 text-right">
                Aksi
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {submissions.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center text-gray-500"
                >
                  Tidak ada pengajuan verifikasi.
                </td>
              </tr>
            ) : (
              submissions.map((submission) => (
                <tr
                  key={submission.id}
                  className="hover:bg-gray-50 transition-colors"
                >
                  <td className="px-4 py-3 text-sm text-gray-900">
                    {submission.teacherName}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">
                    {submission.teacherEmail}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">
                    {submission.documents
                      .map((d: { type: string }) => d.type)
                      .join(', ')
                      .toLowerCase()}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${STATUS_COLORS[submission.status] || 'bg-gray-100 text-gray-800 border-gray-200'}`}>
                      {STATUS_LABELS[submission.status] || submission.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">
                    {formatDateIndonesia(submission.submittedAt)}
                  </td>
                  <td className="px-4 py-3 text-sm text-right">
                    <Link
                      href={`/admin/verification/${submission.id}`}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-xs font-medium transition-colors"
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

      {/* Pagination */}
      {meta.total > 0 && (
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-sm text-gray-600">
            Menampilkan{' '}
            <span className="font-medium text-gray-900">
              {(meta.page - 1) * meta.limit + 1}
            </span> -{' '}
            <span className="font-medium text-gray-900">
              {Math.min(meta.page * meta.limit, meta.total)}
            </span>{' dari '}
            <span className="font-medium text-gray-900">{meta.total}</span>
            data
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handlePageChange(String(Math.max(1, meta.page - 1)))}
              disabled={meta.page <= 1}
              className="px-3 py-1.5 border border-gray-300 rounded-md text-sm font-medium text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
            >
              Sebelumnya
            </button>
            <span className="text-sm text-gray-600">
              Halaman {meta.page} dari{' '}
              <span className="font-medium text-gray-900">
                {Math.ceil(meta.total / meta.limit)}
              </span>
            </span>
            <button
              onClick={() =>
                handlePageChange(String(Math.min(Math.ceil(meta.total / meta.limit), meta.page + 1)))
              }
              disabled={meta.page >= Math.ceil(meta.total / meta.limit)}
              className="px-3 py-1.5 border border-gray-300 rounded-md text-sm font-medium text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
