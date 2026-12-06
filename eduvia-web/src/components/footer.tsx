import Link from 'next/link';
import { ROUTES } from '@/lib/routes';
import { Logo } from '@/components/ui/logo';

const COLUMNS = [
  {
    title: 'Platform',
    links: [
      { label: 'Cari Pengajar', href: ROUTES.pencari.cari },
      { label: 'Pesanan', href: ROUTES.pencari.pesanan() },
    ],
  },
  {
    title: 'Akun',
    links: [
      { label: 'Masuk', href: ROUTES.masuk },
      { label: 'Daftar', href: ROUTES.daftar },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="border-t border-hairline bg-surface">
      <div className="mx-auto max-w-[1280px] px-4 py-12">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2 text-lg font-bold text-ink-deep">
              <Logo />
            </div>
            <p className="mt-3 max-w-sm text-sm text-steel">
              Platform pencarian dan pemesanan sesi belajar privat dengan pengajar
              terverifikasi untuk perjalanan belajar anak.
            </p>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h4 className="text-sm font-semibold text-ink-deep">{col.title}</h4>
              <ul className="mt-3 space-y-2">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-steel transition-colors hover:text-primary"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-hairline pt-6 sm:flex-row">
          <p className="text-xs text-stone">
            &copy; 2026 EduVia. Hak cipta dilindungi.
          </p>
          <p className="text-xs text-stone">
            Dibuat untuk pengalaman belajar yang lebih baik.
          </p>
        </div>
      </div>
    </footer>
  );
}