'use client';

import { useCallback, useState } from 'react';
import { RegisterPencariSchema } from '@/lib/validations';
import { registerPencari } from '@/services/auth.service';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

interface RegisterPencariProps {
  onSuccess: () => void;
}

export function RegisterPencari({ onSuccess }: RegisterPencariProps) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
      // Clear error for this field when user types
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
        const parsed = RegisterPencariSchema.safeParse({
          ...formData,
          role: 'PENCARI' as const,
        });

        if (!parsed.success) {
          const fieldErrors: Record<string, string> = {};
          for (const issue of parsed.error.issues) {
            const path = issue.path[0] as string;
            fieldErrors[path] = issue.message;
          }
          setErrors(fieldErrors);
          return;
        }

        await registerPencari(parsed.data);
        onSuccess();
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
          EMAIL_ALREADY_USED:
            'Email sudah digunakan. Silakan gunakan email lain.',
          ROLE_NOT_ALLOWED: 'Role tidak diizinkan.',
          VALIDATION_ERROR: 'Data yang dikirim tidak valid.',
        };
        setMessage(
          messages[code ?? ''] || 'Terjadi kesalahan saat pendaftaran.',
        );
      } finally {
        setLoading(false);
      }
    },
    [formData, onSuccess],
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Nama Lengkap"
        name="name"
        value={formData.name}
        onChange={handleChange}
        error={errors.name}
        required
      />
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
      <Input
        label="Konfirmasi Password"
        type="password"
        name="confirmPassword"
        value={formData.confirmPassword}
        onChange={handleChange}
        error={errors.confirmPassword}
        required
      />
      {message && (
        <p className="text-sm text-critical-strong text-center">
          {message}
        </p>
      )}
      <Button type="submit" disabled={loading}>
        {loading ? 'Mendaftar...' : 'Daftar sebagai Pencari'}
      </Button>
    </form>
  );
}
