import Link from 'next/link';
import { ROUTES } from '@/lib/routes';

export function VerificationBanner() {
  return (
    <div className="border-b border-warning/30 bg-warning-bg px-4 py-2.5">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-center gap-2 text-sm text-ink">
        <svg
          className="h-4 w-4 shrink-0 text-attention"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
          />
        </svg>
        <span>
          Akun Anda belum terverifikasi. Lengkapi dokumen untuk tampil di pencarian.
        </span>
        <Link
          href={ROUTES.pengajar.verifikasi}
          className="font-semibold text-primary hover:underline"
        >
          Lengkapi
        </Link>
      </div>
    </div>
  );
}