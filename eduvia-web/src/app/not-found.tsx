import Link from 'next/link';
import { ROUTES } from '@/lib/routes';

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-canvas px-4 py-12">
      <div className="max-w-md w-full text-center bg-white rounded-xl border border-hairline shadow-sm p-8">
        <div className="mx-auto w-14 h-14 rounded-full bg-surface-soft text-ink-soft flex items-center justify-center text-2xl font-bold mb-4">
          404
        </div>
        <h1 className="text-2xl font-bold text-ink-deep mb-2">
          Halaman tidak ditemukan
        </h1>
        <p className="text-charcoal text-sm mb-6">
          Tautan yang Anda buka tidak tersedia atau sudah dipindahkan.
        </p>
        <Link
          href={ROUTES.pencari.cari}
          className="inline-block px-5 py-2.5 bg-primary text-on-primary rounded-full text-sm font-medium hover:bg-primary-deep transition-colors"
        >
          Cari pengajar
        </Link>
      </div>
    </main>
  );
}