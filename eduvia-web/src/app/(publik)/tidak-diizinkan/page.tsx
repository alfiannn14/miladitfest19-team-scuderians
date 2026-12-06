import Link from 'next/link';
import { ROUTES } from '@/lib/routes';

export const metadata = {
  title: 'Tidak Diizinkan | EduVia',
};

export default function TidakDiizinkanPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-canvas px-4 py-12">
      <div className="max-w-md w-full text-center bg-white rounded-xl border border-hairline shadow-sm p-8">
        <div className="mx-auto w-14 h-14 rounded-full bg-critical/10 text-critical flex items-center justify-center text-2xl font-bold mb-4">
          403
        </div>
        <h1 className="text-2xl font-bold text-ink-deep mb-2">
          Akses tidak diizinkan
        </h1>
        <p className="text-charcoal text-sm mb-6">
          Akun Anda tidak memiliki izin untuk membuka halaman ini.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href={ROUTES.beranda}
            className="px-5 py-2.5 bg-primary text-on-primary rounded-full text-sm font-medium hover:bg-primary-deep transition-colors"
          >
            Ke beranda
          </Link>
        </div>
      </div>
    </main>
  );
}