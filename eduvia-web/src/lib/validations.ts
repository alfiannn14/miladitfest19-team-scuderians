import { z } from 'zod';

export const RegisterPencariSchema = z.object({
  name: z.string().min(2, 'Nama minimal 2 karakter'),
  email: z.string().email('Format email tidak valid'),
  password: z.string().min(8, 'Password minimal 8 karakter'),
  confirmPassword: z.string(),
  role: z.literal('PENCARI'),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Konfirmasi password tidak cocok',
  path: ['confirmPassword'],
});

export const RegisterPengajarSchema = z.object({
  name: z.string().min(2, 'Nama minimal 2 karakter'),
  email: z.string().email('Format email tidak valid'),
  password: z.string().min(8, 'Password minimal 8 karakter'),
  confirmPassword: z.string(),
  role: z.literal('PENGAJAR'),
  ijazah: z.instanceof(File, { message: 'Ijazah wajib diunggah' }),
  sertifikat: z.array(z.instanceof(File)).max(5, 'Maksimal 5 file sertifikat'),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Konfirmasi password tidak cocok',
  path: ['confirmPassword'],
});

export type RegisterPencariInput = z.infer<typeof RegisterPencariSchema>;
export type RegisterPengajarInput = z.infer<typeof RegisterPengajarSchema>;

export const LoginSchema = z.object({
  email: z.string().email('Format email tidak valid'),
  password: z.string().min(1, 'Password wajib diisi'),
});

export type LoginInput = z.infer<typeof LoginSchema>;

export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_FILE_TYPES = ['application/pdf', 'image/jpeg'];

export function validateFile(file: File): { valid: boolean; error?: string } {
  if (!ALLOWED_FILE_TYPES.includes(file.type)) {
    return { valid: false, error: 'File harus berupa PDF atau JPG' };
  }
  if (file.size > MAX_FILE_SIZE) {
    return { valid: false, error: 'File melebihi batas 5 MB' };
  }
  return { valid: true };
}
