import { redirect } from 'next/navigation';
import { me } from '@/services/auth.service';
import { homeForRole } from '@/lib/routes';
import { DaftarClient } from './daftar-client';

export const metadata = {
  title: 'Daftar | EduVia',
  description: 'Daftar akun EduVia sebagai pencari atau pengajar',
};

export default async function DaftarPage({
  searchParams,
}: {
  searchParams: Promise<{ peran?: string }>;
}) {
  const { peran } = await searchParams;
  const initialRole = peran === 'pengajar' ? 'PENGAJAR' : 'PENCARI';

  try {
    const session = await me();
    if (session?.user) {
      redirect(homeForRole(session.user.role));
    }
  } catch {
    // belum masuk, lanjutkan
  }

  return <DaftarClient initialRole={initialRole} />;
}