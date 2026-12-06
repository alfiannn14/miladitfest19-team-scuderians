'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { RegisterPencari } from '@/components/register/RegisterPencari';
import { RegisterPengajar } from '@/components/register/RegisterPengajar';
import { ROUTES } from '@/lib/routes';
import { Logo } from '@/components/ui/logo';

type Role = 'PENCARI' | 'PENGAJAR';

export function DaftarClient({ initialRole }: { initialRole: Role }) {
  const router = useRouter();
  const [role, setRole] = useState<Role>(initialRole);

  function handleSuccess(registeredRole: Role) {
    if (registeredRole === 'PENGAJAR') {
      router.push(ROUTES.pengajar.profil);
    } else {
      router.push(ROUTES.pencari.cari);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-12">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-feature border border-hairline bg-surface shadow-elevation-2 md:grid-cols-2">
        {/* Brand panel */}
        <div className="relative hidden flex-col justify-between bg-ink-deep p-10 md:flex">
          <div className="flex items-center gap-2 text-lg font-bold text-white">
            <Logo />
          </div>
          <div>
            <h2 className="text-2xl font-bold leading-snug text-white">
              Bergabunglah dengan EduVia.
            </h2>
            <p className="mt-3 text-sm text-disabled-text">
              Temukan pengajar terbaik atau mulai mengajar sebagai tutor terverifikasi.
            </p>
          </div>
          <p className="text-xs text-stone">
            &copy; 2026 EduVia. Hak cipta dilindungi.
          </p>
        </div>

        {/* Form */}
        <div className="p-8 md:p-10">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-ink-deep">Daftar Akun</h1>
            <p className="mt-2 text-sm text-steel">
              Pilih peran Anda untuk melanjutkan.
            </p>
          </div>

          {/* Segmented role toggle */}
          <div
            role="tablist"
            aria-label="Pilih peran"
            className="mb-6 grid grid-cols-2 gap-1 rounded-lg border border-hairline bg-surface-soft p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={role === 'PENCARI'}
              onClick={() => setRole('PENCARI')}
              className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                role === 'PENCARI'
                  ? 'bg-surface text-primary shadow-elevation-1'
                  : 'text-steel hover:text-ink'
              }`}
            >
              Saya mencari pengajar
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={role === 'PENGAJAR'}
              onClick={() => setRole('PENGAJAR')}
              className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                role === 'PENGAJAR'
                  ? 'bg-surface text-primary shadow-elevation-1'
                  : 'text-steel hover:text-ink'
              }`}
            >
              Saya pengajar
            </button>
          </div>

          {role === 'PENCARI' ? (
            <RegisterPencari onSuccess={() => handleSuccess('PENCARI')} />
          ) : (
            <RegisterPengajar onSuccess={() => handleSuccess('PENGAJAR')} />
          )}

          <p className="mt-6 text-center text-sm text-steel">
            Sudah punya akun?{' '}
            <Link
              href={ROUTES.masuk}
              className="font-semibold text-primary hover:underline"
            >
              Masuk di sini
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}