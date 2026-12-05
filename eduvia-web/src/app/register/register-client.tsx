'use client';

import { useRouter } from 'next/navigation';
import { RegisterForm } from '@/components/register/RegisterForm';

export function RegisterPageClient() {
  const router = useRouter();

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-50 px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-xl border border-hairline shadow-sm p-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-ink-deep">Daftar Akun</h1>
          <p className="text-stone-600 mt-2">
            Bergabunglah dengan EduVia untuk menemukan tutor terbaik untuk
            anak Anda.
          </p>
        </div>

        <RegisterForm
          onSuccess={() => {
            router.push('/');
          }}
        />

        <p className="text-center text-sm text-stone-600 mt-6">
          Sudah punya akun?{' '}
          <a href="/login" className="text-primary font-medium hover:underline">
            Masuk di sini
          </a>
        </p>
      </div>
    </div>
  );
}
