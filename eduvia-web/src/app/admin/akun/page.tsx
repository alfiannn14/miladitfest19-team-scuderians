'use client';

import { useCallback, useEffect, useState } from 'react';
import { listUsers, updateUserStatus } from '@/services/admin.service';
import type { AdminUser } from '@/lib/validations';
import { formatDateIndonesia } from '@/services/verification.service';
import { extractError } from '@/lib/booking-format';
import Skeleton from '@/components/ui/skeleton';

const ROLE_LABELS: Record<string, string> = {
  PENCARI: 'Pencari',
  PENGAJAR: 'Pengajar',
  ADMIN: 'Admin',
};

export default function AdminAkunPage() {
  const [role, setRole] = useState('');
  const [isActive, setIsActive] = useState('');
  const [q, setQ] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<AdminUser | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listUsers({
        role: role || undefined,
        isActive: isActive || undefined,
        q: q || undefined,
        page: String(page),
        limit: '10',
      });
      setData(res.data);
      setTotal(res.meta.total);
    } catch (err: unknown) {
      setError(extractError(err, 'Gagal memuat daftar akun'));
      setData([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [role, isActive, q, page]);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggleStatus(user: AdminUser) {
    setConfirmTarget(null);
    setBusyId(user.id);
    setError(null);
    try {
      await updateUserStatus(user.id, { isActive: !user.isActive });
      await load();
    } catch (err: unknown) {
      setError(extractError(err, 'Gagal mengubah status akun'));
    } finally {
      setBusyId(null);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / 10));

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-ink-deep">Kelola Akun</h1>
        <p className="text-ink-soft mt-1">Aktifkan atau nonaktifkan akun pengguna.</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setQ(searchInput.trim());
        }}
        className="flex flex-wrap gap-3 items-end mb-6"
      >
        <div>
          <label className="block text-sm font-medium text-ink mb-1">Cari</label>
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Nama atau email"
            className="px-3 py-2 border border-hairline rounded-md text-sm bg-surface w-56 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink mb-1">Role</label>
          <select
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-hairline rounded-md text-sm bg-surface focus:ring-2 focus:ring-primary focus:border-primary outline-none"
          >
            <option value="">Semua role</option>
            {Object.entries(ROLE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-ink mb-1">Status</label>
          <select
            value={isActive}
            onChange={(e) => {
              setIsActive(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-hairline rounded-md text-sm bg-surface focus:ring-2 focus:ring-primary focus:border-primary outline-none"
          >
            <option value="">Semua status</option>
            <option value="true">Aktif</option>
            <option value="false">Nonaktif</option>
          </select>
        </div>
        <button type="submit" className="px-4 py-2 bg-primary hover:bg-primary-deep text-on-primary rounded-md text-sm font-medium">
          Terapkan
        </button>
      </form>

      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : error ? (
        <div className="p-6 bg-critical-bg border border-critical rounded-lg">
          <p className="text-critical">{error}</p>
          <button type="button" onClick={() => void load()} className="mt-3 px-3 py-1.5 bg-surface border border-critical rounded-md text-sm font-medium text-critical hover:bg-critical-bg">
            Coba lagi
          </button>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto border border-hairline rounded-lg shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-soft border-b border-hairline">
                  <th className="px-4 py-3 text-sm font-semibold text-ink">Nama</th>
                  <th className="px-4 py-3 text-sm font-semibold text-ink">Email</th>
                  <th className="px-4 py-3 text-sm font-semibold text-ink">Role</th>
                  <th className="px-4 py-3 text-sm font-semibold text-ink">Status</th>
                  <th className="px-4 py-3 text-sm font-semibold text-ink">Bergabung</th>
                  <th className="px-4 py-3 text-sm font-semibold text-ink text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {data.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-ink-soft">Tidak ada akun.</td>
                  </tr>
                ) : (
                  data.map((user) => (
                    <tr key={user.id} className="hover:bg-surface-soft transition-colors">
                      <td className="px-4 py-3 text-sm text-ink">{user.name}</td>
                      <td className="px-4 py-3 text-sm text-ink-soft">{user.email}</td>
                      <td className="px-4 py-3 text-sm text-ink-soft">{ROLE_LABELS[user.role] ?? user.role}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${user.isActive ? 'bg-success-bg text-success border-success' : 'bg-surface-soft text-steel border-hairline'}`}>
                          {user.isActive ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-ink-soft">{formatDateIndonesia(user.createdAt)}</td>
                      <td className="px-4 py-3 text-sm text-right">
                        <button
                          type="button"
                          onClick={() => setConfirmTarget(user)}
                          disabled={busyId === user.id}
                          className="px-3 py-1.5 bg-surface border border-hairline text-ink hover:bg-surface-soft rounded-md text-xs font-medium disabled:opacity-50"
                        >
                          {user.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-6">
              <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="px-3 py-1.5 border border-hairline rounded-md text-sm font-medium text-ink hover:bg-surface-soft disabled:opacity-50">
                Sebelumnya
              </button>
              <span className="text-sm text-ink-soft">Halaman {page} / {totalPages}</span>
              <button type="button" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages} className="px-3 py-1.5 border border-hairline rounded-md text-sm font-medium text-ink hover:bg-surface-soft disabled:opacity-50">
                Berikutnya
              </button>
            </div>
          )}
        </>
      )}

      {confirmTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-deep/40 backdrop-blur-sm px-4" onClick={() => setConfirmTarget(null)}>
          <div className="bg-surface rounded-xl shadow-lg p-6 max-w-sm w-full" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-ink-deep mb-2">
              {confirmTarget.isActive ? 'Nonaktifkan Akun' : 'Aktifkan Akun'}
            </h3>
            <p className="text-sm text-ink-soft mb-6">
              {confirmTarget.isActive
                ? `Akun ${confirmTarget.name} akan dinonaktifkan dan tidak dapat masuk.`
                : `Akun ${confirmTarget.name} akan diaktifkan kembali.`}
            </p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmTarget(null)} className="flex-1 px-4 py-2 border border-hairline rounded-lg text-ink hover:bg-surface-soft">
                Batal
              </button>
              <button
                onClick={() => void toggleStatus(confirmTarget)}
                className={`flex-1 px-4 py-2 text-white rounded-lg ${confirmTarget.isActive ? 'bg-critical hover:bg-critical-strong' : 'bg-success hover:bg-success'}`}
              >
                {confirmTarget.isActive ? 'Nonaktifkan' : 'Aktifkan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}