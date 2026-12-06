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

/* ------------------------------------------------------------------ */
/* MATA PELAJARAN (ADMIN)                                             */
/* ------------------------------------------------------------------ */

export const SubjectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Nama mata pelajaran minimal 2 karakter')
    .max(80, 'Nama mata pelajaran maksimal 80 karakter'),
  code: z
    .string()
    .trim()
    .max(20, 'Kode mata pelajaran maksimal 20 karakter')
    .optional()
    .or(z.literal('')),
  isActive: z.boolean().default(true),
});

export type SubjectInput = z.infer<typeof SubjectSchema>;

export const ListSubjectsQuerySchema = z.object({
  search: z.string().optional(),
  isActive: z.enum(['true', 'false']).optional(),
  page: z.string().optional().default('1'),
  limit: z.string().optional().default('10'),
});

export type ListSubjectsQuery = z.infer<typeof ListSubjectsQuerySchema>;

export interface SubjectItem {
  id: string;
  name: string;
  code: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SubjectListResponse {
  data: SubjectItem[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface SubjectResponse {
  data: SubjectItem;
}

export interface CreateSubjectRequest {
  name: string;
  code?: string | null;
  isActive?: boolean;
}

export interface UpdateSubjectRequest {
  name?: string;
  code?: string | null;
  isActive?: boolean;
}

/* ------------------------------------------------------------------ */
/* PROFIL PENGAJAR                                                    */
/* ------------------------------------------------------------------ */

export const TEACHER_TYPES = ['GURU', 'MAHASISWA', 'LULUSAN', 'LAINNYA'] as const;
export type TeacherType = (typeof TEACHER_TYPES)[number];

export const TeacherTypeSchema = z.enum(TEACHER_TYPES, {
  error: 'Jenis pengajar tidak valid',
});

export const TEACHER_TYPE_LABELS: Record<TeacherType, string> = {
  GURU: 'Guru',
  MAHASISWA: 'Mahasiswa',
  LULUSAN: 'Lulusan',
  LAINNYA: 'Lainnya',
};

function optionalNumber(min: number, max: number, label: string) {
  return z.preprocess(
    (value) => {
      if (value === '' || value === null || value === undefined) {
        return undefined;
      }
      const parsed = typeof value === 'number' ? value : Number(value);
      return Number.isFinite(parsed) ? parsed : value;
    },
    z
      .number({ error: `${label} harus berupa angka` })
      .min(min, `${label} minimal ${min}`)
      .max(max, `${label} maksimal ${max}`)
      .optional(),
  );
}

export const TeacherProfileFormSchema = z
  .object({
    teacherType: z
      .union([TeacherTypeSchema, z.literal('')])
      .optional(),
    phone: z
      .string()
      .trim()
      .max(30, 'Nomor telepon maksimal 30 karakter')
      .optional()
      .or(z.literal('')),
    bio: z
      .string()
      .trim()
      .max(1000, 'Bio maksimal 1000 karakter')
      .optional()
      .or(z.literal('')),
    education: z
      .string()
      .trim()
      .max(255, 'Pendidikan maksimal 255 karakter')
      .optional()
      .or(z.literal('')),
    experience: z
      .string()
      .trim()
      .max(1000, 'Pengalaman maksimal 1000 karakter')
      .optional()
      .or(z.literal('')),
    hourlyRate: optionalNumber(1, 10_000_000, 'Tarif per jam'),
    baseLatitude: optionalNumber(-90, 90, 'Latitude'),
    baseLongitude: optionalNumber(-180, 180, 'Longitude'),
    serviceRadiusKm: optionalNumber(1, 30, 'Radius layanan'),
  })
  .refine(
    (data) =>
      (data.baseLatitude === undefined) ===
      (data.baseLongitude === undefined),
    {
      message: 'Latitude dan longitude harus diisi bersama',
      path: ['baseLongitude'],
    },
  );

export type TeacherProfileFormInput = z.infer<typeof TeacherProfileFormSchema>;

export const ALL_DAYS = [
  'SENIN',
  'SELASA',
  'RABU',
  'KAMIS',
  'JUMAT',
  'SABTU',
  'MINGGU',
] as const;

export interface TeacherProfileSubjectItem {
  subjectId: string;
  name: string;
  jenjang: 'SD' | 'SMP' | 'SMA_SMK';
}

export interface TeacherProfileAvailabilityItem {
  day: (typeof ALL_DAYS)[number];
  startTime: string;
  endTime: string;
}

export interface TeacherOwnProfile {
  id: string;
  name: string;
  teacherType: TeacherType | null;
  phone: string | null;
  bio: string | null;
  education: string | null;
  experience: string | null;
  hourlyRate: number | null;
  baseLatitude: number | null;
  baseLongitude: number | null;
  serviceRadiusKm: number;
  areaLabel: string | null;
  isAcceptingBookings: boolean;
  verificationStatus: string;
  verifiedAt: string | null;
  subjects: TeacherProfileSubjectItem[];
  availabilities: TeacherProfileAvailabilityItem[];
  isSearchable: boolean;
  missingForSearch: Array<
    'HOURLY_RATE' | 'LOCATION' | 'SUBJECTS' | 'VERIFICATION'
  >;
  createdAt: string;
  updatedAt: string;
  warnings?: string[];
}

export interface TeacherProfileResponse {
  data: TeacherOwnProfile;
}

export interface TeacherProfileSavedResponse {
  data: TeacherOwnProfile;
}

export interface UpdateTeacherProfileRequest {
  teacherType?: TeacherType | null;
  phone?: string | null;
  bio?: string | null;
  education?: string | null;
  experience?: string | null;
  hourlyRate?: number;
  baseLatitude?: number;
  baseLongitude?: number;
  serviceRadiusKm?: number;
  isAcceptingBookings?: boolean;
}

/* ------------------------------------------------------------------ */
/* BIDANG AJAR PENGAJAR                                               */
/* ------------------------------------------------------------------ */

export const TEACHER_JENJANG = ['SD', 'SMP', 'SMA_SMK'] as const;
export type TeacherJenjang = (typeof TEACHER_JENJANG)[number];

export const JENJANG_LABELS: Record<TeacherJenjang, string> = {
  SD: 'SD',
  SMP: 'SMP',
  SMA_SMK: 'SMA/SMK',
};

export const TeacherSubjectInputSchema = z.object({
  subjectId: z.string().trim().min(1, 'Mata pelajaran wajib dipilih'),
  jenjang: z.enum(TEACHER_JENJANG, { error: 'Jenjang tidak valid' }),
});

export const ReplaceTeacherSubjectsSchema = z.object({
  items: z
    .array(TeacherSubjectInputSchema)
    .min(1, 'Pilih minimal satu bidang ajar'),
});

export type TeacherSubjectInput = z.infer<typeof TeacherSubjectInputSchema>;

export interface TeacherSubjectItem {
  subjectId: string;
  name: string;
  jenjang: TeacherJenjang;
}

export interface TeacherSubjectListResponse {
  data: TeacherSubjectItem[];
}

export interface ReplaceTeacherSubjectsRequest {
  items: TeacherSubjectInput[];
}

export interface SubjectSummary {
  id: string;
  name: string;
}

export interface SubjectCatalogResponse {
  data: SubjectSummary[];
}

/* ------------------------------------------------------------------ */
/* JADWAL KETERSEDIAAN PENGAJAR                                       */
/* ------------------------------------------------------------------ */

export type AvailabilityDay = (typeof ALL_DAYS)[number];

export const DAY_LABELS: Record<AvailabilityDay, string> = {
  SENIN: 'Senin',
  SELASA: 'Selasa',
  RABU: 'Rabu',
  KAMIS: 'Kamis',
  JUMAT: 'Jumat',
  SABTU: 'Sabtu',
  MINGGU: 'Minggu',
};

export const CLOCK_TIME_PATTERN = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

export const ClockTimeSchema = z
  .string()
  .regex(CLOCK_TIME_PATTERN, 'Format jam harus HH:mm');

export const DATE_STRING_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export const DateStringSchema = z
  .string()
  .regex(DATE_STRING_PATTERN, 'Format tanggal harus YYYY-MM-DD')
  .refine((value) => {
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    );
  }, 'Tanggal tidak valid');

export const AvailabilityInputSchema = z
  .object({
    day: z.enum(ALL_DAYS, { error: 'Hari tidak valid' }),
    date: DateStringSchema.nullish(),
    startTime: ClockTimeSchema,
    endTime: ClockTimeSchema,
  })
  .refine((value) => value.startTime < value.endTime, {
    message: 'Jam mulai harus lebih awal dari jam selesai',
    path: ['endTime'],
  });

export const ReplaceAvailabilitiesSchema = z
  .object({
    items: z.array(AvailabilityInputSchema),
  })
  .superRefine((value, ctx) => {
    const rangesByKey = new Map<
      string,
      {
        day: AvailabilityDay;
        ranges: Array<{ startTime: string; endTime: string }>;
      }
    >();

    for (const item of value.items) {
      const key = `${item.day}|${item.date ?? 'weekly'}`;
      const entry = rangesByKey.get(key) ?? { day: item.day, ranges: [] };
      entry.ranges.push({ startTime: item.startTime, endTime: item.endTime });
      rangesByKey.set(key, entry);
    }

    for (const { day, ranges } of rangesByKey.values()) {
      ranges.sort((a, b) =>
        a.startTime < b.startTime ? -1 : a.startTime > b.startTime ? 1 : 0,
      );

      for (let index = 1; index < ranges.length; index += 1) {
        // Rentang bersambung (endTime == startTime berikutnya) diperbolehkan.
        if (ranges[index].startTime < ranges[index - 1].endTime) {
          ctx.addIssue({
            code: 'custom',
            message: `Jadwal hari ${DAY_LABELS[day]} tidak boleh bertumpuk`,
            path: ['items'],
          });
          return;
        }
      }
    }
  });

export type AvailabilityInput = z.infer<typeof AvailabilityInputSchema>;

export interface AvailabilityItem {
  day: AvailabilityDay;
  date: string | null;
  startTime: string;
  endTime: string;
}

export interface AvailabilityListResponse {
  data: AvailabilityItem[];
}

export interface ReplaceAvailabilitiesRequest {
  items: AvailabilityInput[];
}

/* ------------------------------------------------------------------ */
/* PENCARIAN PENGAJAR                                                 */
/* ------------------------------------------------------------------ */

export const TeacherMatchRequestSchema = z.object({
  jenjang: z.enum(TEACHER_JENJANG, { error: 'Jenjang tidak valid' }),
  subjectId: z.string().trim().min(1, 'Mata pelajaran wajib dipilih'),
  latitude: z
    .number()
    .refine(Number.isFinite, 'Latitude tidak valid')
    .min(-90, 'Latitude harus antara -90 dan 90')
    .max(90, 'Latitude harus antara -90 dan 90'),
  longitude: z
    .number()
    .refine(Number.isFinite, 'Longitude tidak valid')
    .min(-180, 'Longitude harus antara -180 dan 180')
    .max(180, 'Longitude harus antara -180 dan 180'),
  excludeTeacherIds: z.array(z.string()).optional(),
});

export type TeacherMatchRequest = z.infer<typeof TeacherMatchRequestSchema>;

export interface TeacherMatchSubject {
  subjectId: string;
  name: string;
  jenjang: TeacherJenjang;
}

export interface TeacherMatchAvailability {
  day: AvailabilityDay;
  date: string | null;
  startTime: string;
  endTime: string;
}

export interface TeacherMatchDetail {
  id: string;
  name: string;
  teacherType: TeacherType | null;
  bio: string | null;
  education: string | null;
  experience: string | null;
  hourlyRate: number | null;
  areaLabel: string | null;
  serviceRadiusKm: number;
  isAcceptingBookings: boolean;
  verificationStatus: string;
  verifiedAt: string | null;
  subjects: Array<{ subjectId: string; name: string; jenjang: TeacherJenjang }>;
  availabilities: Array<{ day: AvailabilityDay; date: string | null; startTime: string; endTime: string }>;
  missingForSearch: string[];
  isSearchable: boolean;
}

export interface TeacherMatchResponse {
  data: {
    teacher: TeacherMatchDetail;
    distanceKm: number;
  };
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

/* ------------------------------------------------------------------ */
/* BOOKING / PEMESANAN                                                */
/* ------------------------------------------------------------------ */

export const BOOKING_STATUSES = [
  'MENUNGGU_KONFIRMASI',
  'DITERIMA',
  'DITOLAK',
  'SELESAI',
  'DIBATALKAN',
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const BookingStatusSchema = z.enum(BOOKING_STATUSES, {
  error: 'Status booking tidak valid',
});

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  MENUNGGU_KONFIRMASI: 'Menunggu Konfirmasi',
  DITERIMA: 'Diterima',
  DITOLAK: 'Ditolak',
  SELESAI: 'Selesai',
  DIBATALKAN: 'Dibatalkan',
};

export const BookingTabSchema = z.enum(['aktif', 'riwayat']);

export type BookingTab = z.infer<typeof BookingTabSchema>;

export const BookingQuoteRequestSchema = z.object({
  teacherId: z.string().trim().min(1, 'Pengajar wajib dipilih'),
  durationHours: z
    .number({ error: 'Durasi harus berupa angka' })
    .int('Durasi harus bilangan bulat')
    .min(1, 'Durasi minimal 1 jam')
    .max(24, 'Durasi maksimal 24 jam'),
  latitude: z
    .number()
    .refine(Number.isFinite, 'Latitude tidak valid')
    .min(-90, 'Latitude harus antara -90 dan 90')
    .max(90, 'Latitude harus antara -90 dan 90'),
  longitude: z
    .number()
    .refine(Number.isFinite, 'Longitude tidak valid')
    .min(-180, 'Longitude harus antara -180 dan 180')
    .max(180, 'Longitude harus antara -180 dan 180'),
});

export type BookingQuoteRequest = z.infer<typeof BookingQuoteRequestSchema>;

export const CreateBookingRequestSchema = z.object({
  teacherId: z.string().trim().min(1, 'Pengajar wajib dipilih'),
  subjectId: z.string().trim().min(1, 'Mata pelajaran wajib dipilih'),
  jenjang: z.enum(TEACHER_JENJANG, { error: 'Jenjang tidak valid' }),
  startAt: z.string().trim().min(1, 'Jadwal mulai wajib diisi'),
  durationHours: z
    .number({ error: 'Durasi harus berupa angka' })
    .int('Durasi harus bilangan bulat')
    .min(1, 'Durasi minimal 1 jam')
    .max(24, 'Durasi maksimal 24 jam'),
  latitude: z
    .number()
    .refine(Number.isFinite, 'Latitude tidak valid')
    .min(-90, 'Latitude harus antara -90 dan 90')
    .max(90, 'Latitude harus antara -90 dan 90'),
  longitude: z
    .number()
    .refine(Number.isFinite, 'Longitude tidak valid')
    .min(-180, 'Longitude harus antara -180 dan 180')
    .max(180, 'Longitude harus antara -180 dan 180'),
  addressNote: z
    .string()
    .trim()
    .max(300, 'Catatan alamat maksimal 300 karakter')
    .optional()
    .or(z.literal('')),
});

export type CreateBookingRequest = z.infer<typeof CreateBookingRequestSchema>;

export const RejectBookingRequestSchema = z.object({
  reason: z
    .string()
    .trim()
    .max(300, 'Alasan maksimal 300 karakter')
    .optional()
    .or(z.literal('')),
});

export type RejectBookingRequest = z.infer<typeof RejectBookingRequestSchema>;

export const ListBookingsQuerySchema = z.object({
  tab: BookingTabSchema.optional(),
  status: BookingStatusSchema.optional(),
  page: z.string().optional(),
  limit: z.string().optional(),
});

export type ListBookingsQuery = z.infer<typeof ListBookingsQuerySchema>;

export interface BookingTeacherRef {
  id: string;
  name: string;
  areaLabel: string | null;
}

export interface BookingSeekerRef {
  id: string;
  name: string;
}

export interface BookingSubjectRef {
  id: string;
  name: string;
}

export interface BookingLocation {
  latitude: number;
  longitude: number;
  addressNote: string | null;
}

export interface BookingBase {
  id: string;
  status: BookingStatus;
  subject: BookingSubjectRef;
  jenjang: TeacherJenjang;
  startAt: string;
  durationHours: number;
  distanceKm: number | null;
  hourlyRateSnapshot: number;
  transportFee: number;
  totalPrice: number;
  respondedAt: string | null;
  rejectionReason: string | null;
  createdAt: string;
}

export interface SeekerBooking extends BookingBase {
  teacher: BookingTeacherRef;
  location: BookingLocation;
}

export interface TeacherBooking extends BookingBase {
  seeker: BookingSeekerRef;
  location: BookingLocation | null;
  teacherLocation: BookingLocation | null;
}

export type BookingDetail = SeekerBooking | TeacherBooking;

export interface BookingListResponse {
  data: BookingDetail[];
  meta: {
    page: number;
    limit: number;
    total: number;
  };
}

export interface BookingDetailResponse {
  data: BookingDetail;
}

export interface BookingQuote {
  hourlyRate: number;
  durationHours: number;
  transportFee: number;
  totalPrice: number;
  distanceKm: number;
}

export interface BookingQuoteResponse {
  data: BookingQuote;
}

/* ------------------------------------------------------------------ */
/* AREA LAYANAN PENGAJAR                                              */
/* ------------------------------------------------------------------ */

export interface ServiceAreaRequest {
  areaLabel?: string;
  baseLatitude: number;
  baseLongitude: number;
  serviceRadiusKm?: number;
}

export interface ServiceArea {
  areaLabel: string | null;
  baseLatitude: number;
  baseLongitude: number;
  serviceRadiusKm: number;
}

export interface ServiceAreaResponse {
  data: ServiceArea;
}

/* ------------------------------------------------------------------ */
/* ADMIN DASHBOARD, PEMESANAN, AKUN                                   */
/* ------------------------------------------------------------------ */

export interface AdminDashboard {
  pendingVerificationCount: number;
  oldestPendingSubmittedAt: string | null;
  activeTeacherCount: number;
  todayBookingCount: number;
}

export interface AdminDashboardResponse {
  data: AdminDashboard;
}

export interface AdminBooking extends BookingBase {
  teacher: BookingSeekerRef;
  seeker: BookingSeekerRef;
  location: BookingLocation;
}

export interface AdminBookingListResponse {
  data: AdminBooking[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages?: number;
  };
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  verificationStatus?: string;
}

export interface AdminUserListResponse {
  data: AdminUser[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages?: number;
  };
}

export interface AdminUserResponse {
  data: AdminUser;
}

export interface UpdateUserStatusRequest {
  isActive: boolean;
}

/* ------------------------------------------------------------------ */
/* DETAIL PENGAJAR & KETERSEDIAAN (PENCARI)                          */
/* ------------------------------------------------------------------ */

export interface TeacherDetail extends TeacherMatchDetail {
  distanceKm?: number | null;
}

export interface TeacherDetailResponse {
  data: TeacherDetail;
}

export interface DateAvailabilitySlot {
  startTime: string;
  endTime: string;
}

export interface DateAvailability {
  date: string;
  day: AvailabilityDay;
  slots: DateAvailabilitySlot[];
}

export interface DateAvailabilityResponse {
  data: DateAvailability;
}
