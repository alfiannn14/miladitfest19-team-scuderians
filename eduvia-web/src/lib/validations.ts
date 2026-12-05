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

/* ------------------------------------------------------------------ */
/* VALIDASI VERIFIKASI PENGAJAR (ADMIN)                               */
/* ------------------------------------------------------------------ */

export const VerificationStatusSchema = z.enum([
  'MENUNGGU_PENINJAUAN',
  'TERVERIFIKASI',
  'DITOLAK',
  'PERLU_PERBAIKAN',
]);

export type VerificationStatus = z.infer<typeof VerificationStatusSchema>;

export const ListVerificationQueueQuerySchema = z.object({
  status: VerificationStatusSchema.optional(),
  sort: z
    .enum(['submittedAt:asc', 'submittedAt:desc'])
    .optional()
    .default('submittedAt:asc'),
  page: z.string().optional().default('1'),
  limit: z.string().optional().default('10'),
});

export type ListVerificationQueueQuery = z.infer<
  typeof ListVerificationQueueQuerySchema
>;

export const ApprovalChecksSchema = z.object({
  checkReadable: z.boolean(),
  checkNameMatches: z.boolean(),
  checkSubjectMatches: z.boolean(),
});

export type ApprovalChecks = z.infer<typeof ApprovalChecksSchema>;

export const ApproveSubmissionRequestSchema = z.object({
  checks: ApprovalChecksSchema,
});

export type ApproveSubmissionRequest = z.infer<
  typeof ApproveSubmissionRequestSchema
>;

export const RejectionChecksSchema = z.object({
  checkReadable: z.boolean(),
  checkNameMatches: z.boolean(),
  checkSubjectMatches: z.boolean(),
});

export type RejectionChecks = z.infer<typeof RejectionChecksSchema>;

export const RejectSubmissionRequestSchema = z.object({
  adminNote: z.string().min(10, 'Catatan penolakan minimal 10 karakter'),
  checks: RejectionChecksSchema,
});

export type RejectSubmissionRequest = z.infer<
  typeof RejectSubmissionRequestSchema
>;

/* ------------------------------------------------------------------ */
/* RESPONSE TYPES (sinkron dengan backend DTO)                        */
/* ------------------------------------------------------------------ */

export interface VerificationDocumentDto {
  id: string;
  type: 'IJAZAH' | 'SERTIFIKAT';
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface SubmissionListItem {
  id: string;
  teacherProfileId: string;
  teacherName: string;
  teacherEmail: string;
  status: string;
  submittedAt: string;
  documents: VerificationDocumentDto[];
}

export interface AdminSubmissionListResponse {
  data: SubmissionListItem[];
  meta: {
    page: number;
    limit: number;
    total: number;
  };
}

export interface AdminSubmissionDetailResponse {
  id: string;
  teacherProfileId: string;
  teacherName: string;
  teacherEmail: string;
  status: string;
  submittedAt: string;
  reviewerId: string | null;
  reviewedAt: string | null;
  verifiedAt: string | null;
  adminNote: string | null;
  documents: VerificationDocumentDto[];
}

/* ------------------------------------------------------------------ */
/* RESPONSE STATUS VERIFIKASI PENGAJAR (GET /auth/me)                 */
/* ------------------------------------------------------------------ */

export interface VerificationSubmissionDto {
  id: string;
  status: string;
  submittedAt: string;
  reviewedAt: string | null;
  adminNote: string | null;
  documents: VerificationDocumentDto[];
}

/* ------------------------------------------------------------------ */
/* RESPONSE UNGGAH ULANG PENGAJAR (POST /teacher/verification-submissions) */
/* ------------------------------------------------------------------ */

export interface TeacherSubmissionResponse {
  id: string;
  status: string;
  submittedAt: string;
  reviewedAt: string | null;
  adminNote: string | null;
  documents: VerificationDocumentDto[];
}

export function validateFile(file: File): { valid: boolean; error?: string } {
  if (!ALLOWED_FILE_TYPES.includes(file.type)) {
    return { valid: false, error: 'File harus berupa PDF atau JPG' };
  }
  if (file.size > MAX_FILE_SIZE) {
    return { valid: false, error: 'File melebihi batas 5 MB' };
  }
  return { valid: true };
}
