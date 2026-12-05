'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LoginSchema } from '@/lib/validations';
import { login } from '@/services/auth.service';
import { useSession } from '@/lib/session';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export default function LoginPage() {
  const router = useRouter();
  const { login: sessionLogin } = useSession();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
      if (errors[e.target.name]) {
        setErrors((prev) => {
          const next = { ...prev };
          delete next[e.target.name];
          return next;
        });
      }
    },
    [errors],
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

        // Role-based redirect
        router.push('/');
      } catch (error: unknown) {
        const code =
          error &&
          typeof error === 'object' &&
          'response' in error
            ? (error as {
                response?: { data?: { code?: string } };
              }).response?.data?.code
            : null;

        const messages: Record<string, string> = {
          INVALID_CREDENTIALS: 'Email atau password salah.',
          ACCOUNT_INACTIVE: 'Akun tidak aktif.',
          INVALID_TOKEN: 'Sesi tidak valid. Silakan masuk lagi.',
          TEACHER_NOT_VERIFIED: 'Akun pengajar belum diverifikasi oleh administrator.',
        };
        setMessage(messages[code ?? ''] || 'Terjadi kesalahan saat masuk.');
      } finally {
        setLoading(false);
      }
    },
    [formData, errors, router, sessionLogin],
  );

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-50 px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-xl border border-hairline shadow-sm p-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-ink-deep">Masuk</h1>
          <p className="text-stone-600 mt-2">
            Selamat datang kembali ke EduVia.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email"
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            error={errors.email}
            required
          />
          <Input
            label="Password"
            type="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            error={errors.password}
            required
          />
          {message && (
            <p className="text-sm text-critical-strong text-center">
              {message}
            </p>
          )}
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Masuk...' : 'Masuk'}
          </Button>
        </form>

        <p className="text-center text-sm text-stone-600 mt-6">
          Belum punya akun?{' '}
          <a href="/register" className="text-primary font-medium hover:underline">
            Daftar di sini
          </a>
        </p>
      </div>
    </div>
  );
}
