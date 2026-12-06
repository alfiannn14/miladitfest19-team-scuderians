'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ZodError } from 'zod';
import {
  JENJANG_LABELS,
  ReplaceTeacherSubjectsSchema,
  TEACHER_JENJANG,
  type SubjectSummary,
  type TeacherJenjang,
  type TeacherSubjectItem,
  type ReplaceTeacherSubjectsRequest,
} from '@/lib/validations';
import {
  getMySubjects,
  replaceMySubjects,
} from '@/services/teacher-subject.service';
import { getSubjectCatalog } from '@/services/subject-catalog.service';
import { ROUTES } from '@/lib/routes';
import Skeleton from '@/components/ui/skeleton';

function extractError(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const message = (err as { response?: { data?: { message?: string } } }).response?.data?.message;
    if (message) return message;
  }
  if (err instanceof ZodError) return err.issues[0]?.message ?? fallback;
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

function keyOf(subjectId: string, jenjang: TeacherJenjang): string {
  return `${subjectId}:${jenjang}`;
}

export default function PengajarBidangAjarPage() {
  const [catalog, setCatalog] = useState<SubjectSummary[]>([]);
  const [selected, setSelected] = useState<TeacherSubjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [newSubjectId, setNewSubjectId] = useState('');
  const [newJenjang, setNewJenjang] = useState<TeacherJenjang>('SMP');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [mine, subjects] = await Promise.all([getMySubjects(), getSubjectCatalog()]);
      setSelected(mine.data);
      setCatalog(subjects.data);
    } catch (err: unknown) {
      setError(extractError(err, 'Gagal memuat bidang ajar'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const selectedKeys = useMemo(
    () => new Set(selected.map((item) => keyOf(item.subjectId, item.jenjang))),
    [selected],
  );

  function handleAdd() {
    setFormError(null);
    setNotice(null);
    if (!newSubjectId) {
      setFormError('Pilih mata pelajaran terlebih dahulu.');
      return;
    }
    const subject = catalog.find((item) => item.id === newSubjectId);
    if (!subject) {
      setFormError('Mata pelajaran tidak ditemukan.');
      return;
    }
    if (selectedKeys.has(keyOf(newSubjectId, newJenjang))) {
      setFormError(`${subject.name} untuk jenjang ${JENJANG_LABELS[newJenjang]} sudah ada.`);
      return;
    }
    setSelected((prev) => [...prev, { subjectId: newSubjectId, name: subject.name, jenjang: newJenjang }]);
    setNewSubjectId('');
  }

  function handleRemove(subjectId: string, jenjang: TeacherJenjang) {
    setFormError(null);
    setNotice(null);
    setSelected((prev) => prev.filter((item) => !(item.subjectId === subjectId && item.jenjang === jenjang)));
  }

  async function handleSave() {
    setFormError(null);
    setNotice(null);
    let parsed: ReplaceTeacherSubjectsRequest;
    try {
      parsed = ReplaceTeacherSubjectsSchema.parse({
        items: selected.map((item) => ({ subjectId: item.subjectId, jenjang: item.jenjang })),
      });
    } catch (err: unknown) {
      setFormError(extractError(err, 'Bidang ajar tidak valid'));
      return;
    }
    setSaving(true);
    try {
      const response = await replaceMySubjects(parsed);
      setSelected(response.data);
      setNotice('Bidang ajar berhasil disimpan.');
    } catch (err: unknown) {
      setFormError(extractError(err, 'Gagal menyimpan bidang ajar'));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-56 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="p-6 bg-critical-bg border border-critical rounded-lg">
          <p className="text-critical">{error}</p>
          <button
            type="button"
            onClick={() => void load()}
            className="mt-3 px-3 py-1.5 bg-surface border border-critical rounded-md text-sm font-medium text-critical hover:bg-critical-bg"
          >
            Coba lagi
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-[28px] font-semibold text-ink-deep">Bidang Ajar</h1>
        <p className="text-ink-soft mt-1">
          Pilih mata pelajaran dan jenjang yang Anda ajarkan. Minimal satu bidang ajar
          diperlukan agar profil tampil di pencarian.
        </p>
      </div>

      {notice && (
        <div className="mb-4 px-4 py-3 rounded-md border bg-success-bg border-success text-sm text-success">{notice}</div>
      )}
      {formError && (
        <div className="mb-4 px-4 py-3 rounded-md border bg-critical-bg border-critical text-sm text-critical">{formError}</div>
      )}

      <section className="border border-hairline rounded-lg p-5 mb-6">
        <h2 className="text-lg font-semibold text-ink-deep mb-4">Tambah Bidang Ajar</h2>
        <div className="grid grid-cols-1 md:grid-cols-[1fr_180px_auto] gap-3 items-end">
          <div>
            <label htmlFor="subject-catalog" className="block text-sm font-medium text-ink mb-1">
              Mata Pelajaran
            </label>
            <select
              id="subject-catalog"
              value={newSubjectId}
              onChange={(e) => setNewSubjectId(e.target.value)}
              className="w-full px-3 py-2 border border-hairline rounded-md text-sm bg-surface focus:ring-2 focus:ring-primary focus:border-primary outline-none"
            >
              <option value="">Pilih mata pelajaran</option>
              {catalog.map((subject) => (
                <option key={subject.id} value={subject.id}>{subject.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="subject-jenjang" className="block text-sm font-medium text-ink mb-1">
              Jenjang
            </label>
            <select
              id="subject-jenjang"
              value={newJenjang}
              onChange={(e) => setNewJenjang(e.target.value as TeacherJenjang)}
              className="w-full px-3 py-2 border border-hairline rounded-md text-sm bg-surface focus:ring-2 focus:ring-primary focus:border-primary outline-none"
            >
              {TEACHER_JENJANG.map((jenjang) => (
                <option key={jenjang} value={jenjang}>{JENJANG_LABELS[jenjang]}</option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={handleAdd}
            className="px-4 py-2 bg-surface border border-hairline rounded-md text-sm font-medium text-ink hover:bg-surface-soft transition-colors"
          >
            Tambah
          </button>
        </div>
        {catalog.length === 0 && (
          <p className="mt-3 text-sm text-attention">
            Belum ada mata pelajaran aktif. Hubungi admin untuk menambahkan mata pelajaran.
          </p>
        )}
      </section>

      <section className="border border-hairline rounded-lg overflow-x-auto">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-hairline">
          <h2 className="text-lg font-semibold text-ink-deep">Bidang Ajar Terpilih</h2>
          <span className="text-sm text-ink-soft">{selected.length} bidang ajar</span>
        </div>
        {selected.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-ink-soft">
            Belum ada bidang ajar. Tambahkan minimal satu.
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-surface-soft text-left text-xs uppercase tracking-wide text-ink-soft">
              <tr>
                <th className="px-5 py-3 font-medium">Mata Pelajaran</th>
                <th className="px-5 py-3 font-medium">Jenjang</th>
                <th className="px-5 py-3 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {selected.map((item) => (
                <tr key={keyOf(item.subjectId, item.jenjang)} className="border-t border-hairline">
                  <td className="px-5 py-3 text-ink">{item.name}</td>
                  <td className="px-5 py-3 text-ink-soft">{JENJANG_LABELS[item.jenjang]}</td>
                  <td className="px-5 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleRemove(item.subjectId, item.jenjang)}
                      className="text-sm font-medium text-critical hover:text-critical"
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <div className="flex items-center justify-between gap-4 mt-6">
        <Link href={ROUTES.pengajar.profil} className="text-sm font-medium text-primary hover:text-primary-deep">
          Kembali ke profil
        </Link>
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving || selected.length === 0}
          className="px-5 py-2.5 bg-primary text-on-primary rounded-full text-sm font-medium hover:bg-primary-deep transition-colors disabled:opacity-50"
        >
          {saving ? 'Menyimpan...' : 'Simpan Bidang Ajar'}
        </button>
      </div>
    </div>
  );
}