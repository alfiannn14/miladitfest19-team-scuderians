'use client';

import { useSession } from '@/lib/session';
import Link from 'next/link';

const STATUS_LABELS: Record<string, string> = {
  MENUNGGU_PENINJAUAN: 'Menunggu Peninjauan',
  TERVERIFIKASI: 'Terverifikasi',
  DITOLAK: 'Ditolak',
  PERLU_PERBAIKAN: 'Perlu Perbaikan',
};

export function VerificationBanner() {
  const { user } = useSession();

  if (!user?.user || user.user.role !== 'PENGAJAR') return null;
  const status = user.teacherProfile?.verificationStatus;
  if (status === 'TERVERIFIKASI') return null;

  return (
    <div className="border border-hairline bg-amber-50 px-4 py-3">
      <div className="max-w-[1280px] mx-auto flex items-center gap-3 text-sm">
        <span className="text-orange-800 font-medium">Perhatian:</span>
        <span className="text-ink">
          Akun pengajar Anda berstatus{' '}
          <span className="font-semibold text-orange-800">{STATUS_LABELS[status ?? ''] ?? '-'}</span>.
        </span>{' '}
        <Link href="/akun/verifikasi" className="text-primary font-medium hover:underline">
          Lihat detail verifikasi
        </Link>
      </div>
    </div>
  );
}
