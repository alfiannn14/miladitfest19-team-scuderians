'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ROUTES } from '@/lib/routes';

const LINKS = [
  { href: ROUTES.admin.dashboard, label: 'Dashboard' },
  { href: ROUTES.admin.verifikasi, label: 'Verifikasi' },
  { href: ROUTES.admin.pemesanan, label: 'Pemesanan' },
  { href: ROUTES.admin.akun, label: 'Akun' },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav className="lg:w-56 lg:shrink-0">
      <ul className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
        {LINKS.map((link) => {
          const active =
            pathname === link.href || pathname.startsWith(`${link.href}/`);
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                className={`block whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-primary-soft text-primary'
                    : 'text-steel hover:bg-surface-soft hover:text-ink'
                }`}
              >
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}