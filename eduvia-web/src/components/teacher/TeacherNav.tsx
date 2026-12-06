'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ROUTES } from '@/lib/routes';

const LINKS = [
  { href: ROUTES.pengajar.dashboard, label: 'Dashboard' },
  { href: ROUTES.pengajar.profil, label: 'Profil' },
  { href: ROUTES.pengajar.bidangAjar, label: 'Bidang Ajar' },
  { href: ROUTES.pengajar.tarif, label: 'Tarif' },
  { href: ROUTES.pengajar.jadwal, label: 'Jadwal' },
  { href: ROUTES.pengajar.areaLayanan, label: 'Area Layanan' },
  { href: ROUTES.pengajar.verifikasi, label: 'Verifikasi' },
  { href: ROUTES.pengajar.permintaan(), label: 'Permintaan' },
];

export function TeacherNav() {
  const pathname = usePathname();

  return (
    <nav className="border-b border-hairline bg-white">
      <div className="max-w-5xl mx-auto px-4 flex gap-1 overflow-x-auto">
        {LINKS.map((link) => {
          const active =
            pathname === link.href || pathname.startsWith(`${link.href}/`);

          return (
            <Link
              key={link.href}
              href={link.href}
              className={`whitespace-nowrap px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                active
                  ? 'border-primary text-primary'
                  : 'border-transparent text-ink-soft hover:text-ink hover:border-hairline'
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}