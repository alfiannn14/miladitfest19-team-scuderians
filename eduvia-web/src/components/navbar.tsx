"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ROUTES } from "@/lib/routes";
import { AccountMenu } from "@/components/AccountMenu";
import { Logo } from "@/components/ui/logo";

const LINKS = [
  { href: ROUTES.beranda, label: "Beranda" },
  { href: ROUTES.pencari.cari, label: "Cari Pengajar" },
  { href: ROUTES.pencari.pesanan(), label: "Pesanan" },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-40 border-b border-hairline bg-canvas/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-4">
        <Link
          href={ROUTES.beranda}
          className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink-deep"
        >
          <Logo />
        </Link>

        <div className="hidden items-center gap-6 text-sm font-medium md:flex">
          {LINKS.map((link) => {
            const active =
              link.href === ROUTES.beranda
                ? pathname === ROUTES.beranda
                : pathname === link.href ||
                  pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`transition-colors hover:text-primary ${
                  active ? "text-primary" : "text-ink"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        <div className="hidden md:block">
          <AccountMenu />
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Buka menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-ink hover:bg-surface-soft md:hidden"
        >
          <svg
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d={open ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"}
            />
          </svg>
        </button>
      </div>

      {open && (
        <div className="border-t border-hairline bg-surface px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-ink hover:bg-surface-soft"
              >
                {link.label}
              </Link>
            ))}
          </div>
          <div className="mt-3 border-t border-hairline pt-3">
            <AccountMenu />
          </div>
        </div>
      )}
    </nav>
  );
}
