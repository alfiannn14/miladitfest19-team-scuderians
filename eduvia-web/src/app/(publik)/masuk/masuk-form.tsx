'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LoginSchema } from '@/lib/validations';
import { me as meApi } from '@/services/auth.service';
import { useSession } from '@/lib/session';
import { homeForRole, ROUTES } from '@/lib/routes';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/ui/logo';

export function MasukForm({ next }: { next: string | null }) {
  const router = useRouter();
  const { login: sessionLogin } = useSession();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const { name, value } = e.target;
      setFormData((prev) => ({ ...prev, [name]: value }));
      setErrors((prev) => {
        if (!prev[name]) return prev;
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    },
    [],
  );

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setErrors({});
      setMessage(null);
      setLoading(true);

      try {
        const parsed = LoginSchema.safeParse(formData);
        if (!parsed.success) {
          const fieldErrors: Record<string, string> = {};
          for (const issue of parsed.error.issues) {
            const path = issue.path[0] as string;
            fieldErrors[path] = issue.message;
          }
          setErrors(fieldErrors);
          return;
        }

        await sessionLogin(parsed.data.email, parsed.data.password);
        const current = await meApi();
        const role = current?.user?.role;
        router.push(next ?? homeForRole(role));
      } catch (error: unknown) {
        const code =
          error && typeof error === 'object' && 'response' in error
            ? (error as { response?: { data?: { code?: string } } }).response
                ?.data?.code
            : null;
        const messages: Record<string, string> = {
          INVALID_CREDENTIALS: 'Email atau kata sandi salah.',
          ACCOUNT_INACTIVE: 'Akun tidak aktif.',
          INVALID_TOKEN: 'Sesi tidak valid. Silakan masuk lagi.',
        };
        setMessage(messages[code ?? ''] || 'Terjadi kesalahan saat masuk.');
      } finally {
        setLoading(false);
      }
    },
    [formData, next, router, sessionLogin],
  );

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
              Belajar lebih percaya diri bersama pengajar terverifikasi.
            </h2>
            <p className="mt-3 text-sm text-disabled-text">
              Masuk untuk melanjutkan perjalanan belajar anak Anda.
            </p>
          </div>
          <p className="text-xs text-stone">
            &copy; 2026 EduVia. Hak cipta dilindungi.
          </p>
        </div>

        {/* Form */}
        <div className="p-8 md:p-10">
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-ink-deep">Masuk</h1>
            <p className="mt-2 text-sm text-steel">
              Selamat datang kembali ke EduVia.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="nama@email.com"
              value={formData.email}
              onChange={handleChange}
              error={errors.email}
              required
            />

            <div className="space-y-1.5">
              <label
                htmlFor="password"
                className="block text-sm font-medium text-ink"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={formData.password}
                  onChange={handleChange}
                  aria-invalid={errors.password ? true : undefined}
                  className={`w-full rounded-input border bg-surface px-3.5 py-2.5 pr-11 text-sm text-ink placeholder:text-stone transition-colors focus:outline-none focus:ring-2 ${
                    errors.password
                      ? 'border-critical-strong focus:ring-critical-strong'
                      : 'border-hairline focus:border-primary focus:ring-primary'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-steel hover:bg-surface-soft hover:text-ink"
                >
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    {showPassword ? (
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m6.858-6.487A10.025 10.025 0 0112 3c4.478 0 8.268 2.943 9.543 7a9.97 9.97 0 01-1.563 3.029m-6.858 6.487A10.025 10.025 0 0012 21"
                      />
                    ) : (
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0zm2.5 0a9.5 9.5 0 11-19 0 9.5 9.5 0 0119 0z"
                      />
                    )}
                    {showPassword && (
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 3l18 18"
                      />
                    )}
                  </svg>
                </button>
              </div>
              {errors.password && (
                <p className="text-xs font-medium text-critical">{errors.password}</p>
              )}
            </div>

            {message && (
              <div
                role="alert"
                className="rounded-lg bg-critical-bg px-4 py-3 text-sm text-critical"
              >
                {message}
              </div>
            )}

            <Button type="submit" disabled={loading} className="w-full">
              {loading ? 'Masuk...' : 'Masuk'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-steel">
            Belum punya akun?{' '}
            <Link
              href={ROUTES.daftar}
              className="font-semibold text-primary hover:underline"
            >
              Daftar di sini
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}