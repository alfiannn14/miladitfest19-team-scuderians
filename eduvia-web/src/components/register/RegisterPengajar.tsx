'use client';

import { useCallback, useState } from 'react';
import { RegisterPengajarSchema } from '@/lib/validations';
import { registerPengajar } from '@/services/auth.service';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { FileUpload } from '@/components/register/FileUpload';

interface RegisterPengajarProps {
  onSuccess: () => void;
}

export function RegisterPengajar({ onSuccess }: RegisterPengajarProps) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [ijazah, setIjazah] = useState<Array<{ file: File; preview: string }>>(
    [],
  );
  const [sertifikat, setSertifikat] = useState<Array<{
    file: File;
    preview: string;
  }>>([]);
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
        const parsed = RegisterPengajarSchema.safeParse({
          ...formData,
          role: 'PENGAJAR' as const,
          ijazah: ijazah.length > 0 ? ijazah[0].file : null,
          sertifikat: sertifikat.map((s) => s.file),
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

        await registerPengajar(parsed.data);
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
          IJAZAH_REQUIRED: 'Ijazah wajib diunggah untuk pendaftaran Pengajar.',
          VALIDATION_ERROR: 'Data yang dikirim tidak valid.',
          FILE_TOO_LARGE: 'File melebihi batas ukuran 5 MB.',
          UNSUPPORTED_FILE_TYPE:
            'File harus berupa PDF atau JPG.',
        };
        setMessage(
          messages[code ?? ''] || 'Terjadi kesalahan saat pendaftaran.',
        );
      } finally {
        setLoading(false);
      }
    },
    [formData, ijazah, sertifikat, onSuccess],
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
      <FileUpload
        label="Ijazah"
        accept=".pdf,.jpg,.jpeg"
        required
        value={ijazah}
        onChange={setIjazah}
        error={errors.ijazah}
      />
      <FileUpload
        label="Dokumen Pendukung"
        accept=".pdf,.jpg,.jpeg"
        multiple
        maxFiles={5}
        value={sertifikat}
        onChange={setSertifikat}
        error={errors.sertifikat}
      />
      {message && (
        <p className="text-sm text-critical-strong text-center">
          {message}
        </p>
      )}
      <Button type="submit" disabled={loading}>
        {loading ? 'Mendaftar...' : 'Daftar sebagai Pengajar'}
      </Button>
    </form>
  );
}
