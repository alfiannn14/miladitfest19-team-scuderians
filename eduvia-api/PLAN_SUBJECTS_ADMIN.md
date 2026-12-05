# Rencana Pengembangan & Integrasi Modul Subjects (Admin)
## Backend: /eduvia-api  |  Frontend: /eduvia-web

### 1. Latar Belakang
Butuh fitur CRUD mata pelajaran (subject) khusus administrator, karena mata pelajaran adalah referensi dasar dalam alur pencarian tutor dan pemesanan (booking). Semua operasi CREATE/UPDATE/DELETE dibatasi hanya untuk role `ADMIN` melalui `AuthGuard` + `AdminGuard`.

### 2. Scope
- Backend: modul `Subjects` di `/eduvia-api` dengan endpoint CRUD (`/admin/subjects`).
- Frontend: halaman `Mata Pelajaran` di `/eduvia-web` di bawah `/admin/subjects`, hanya untuk admin.
- Data seed: daftar mata pelajaran awal (Matematika, Bahasa Inggris, IPA, IPS, Bahasa Indonesia, dll).

### 3. Backend — Prisma Schema

Tambah model `Subject` di `prisma/schema.prisma`:

```prisma
model Subject {
  id        String   @id @default(cuid())
  name      String   @unique
  code      String?  @unique  // contoh: MTH, ENG, SCI
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([name])
  @@index([isActive])
}
```

Buat migration baru (contoh: `add_subjects`) dan generate Prisma client:
- `npx prisma migrate dev --name add_subjects`
- `npx prisma generate`

### 4. Backend — Modul `Subjects`

Struktur file baru di `src/admin/subjects/`:

```
src/admin/subjects/
├── subjects.controller.ts   # GET/POST/PATCH/DELETE /admin/subjects
├── subjects.service.ts      # logika CRUD + validasi
├── subjects.module.ts       # SubjectModule
├── subjects.exception.ts    # SubjectError (SUBJECT_ALREADY_EXISTS, NOT_FOUND, VALIDATION_ERROR)
└── dto/
    ├── index.ts
    ├── list-subjects-query.dto.ts     # page, limit, search, isActive
    ├── subject-list-response.dto.ts   # data + meta
    ├── subject-detail-response.dto.ts # detail satu subject
    ├── create-subject-request.dto.ts  # name, code, isActive
    └── update-subject-request.dto.ts  # name?, code?, isActive?
```

Endpoint:

| Method | Path | Deskripsi | Auth | Role |
|--------|------|-----------|------|------|
| GET | `/admin/subjects` | Daftar subject (pagination + search + filter isActive) | Bearer | ADMIN |
| GET | `/admin/subjects/:id` | Detail subject | Bearer | ADMIN |
| POST | `/admin/subjects` | Buat subject baru | Bearer | ADMIN |
| PATCH | `/admin/subjects/:id` | Update subject | Bearer | ADMIN |
| DELETE | `/admin/subjects/:id` | Hapus subject (soft/hard) | Bearer | ADMIN |

Validasi:
- `name` wajib diisi, minimal 2 karakter, unik.
- `code` opsional, unik jika diisi.
- Jika name sudah ada -> 422 `SUBJECT_ALREADY_EXISTS`.
- Jika subject tidak ditemukan -> 404 `NOT_FOUND`.

Rate limiting: ikuti pola `Throttle` yang sudah ada (mis. limit 30/60 menit untuk list, 10/60 untuk mutasi).

### 5. Registrasi di `AppModule`

Impor `SubjectsModule` di `src/app.module.ts` bersama `BookingModule`, `VerificationModule`, dll.

### 6. Frontend — Halaman Mata Pelajaran (Admin)

Struktur file baru di `/eduvia-web`:

```
src/
├── lib/
│   └── validations.ts          # tambah skema zod Subject + tipe respons
├── services/
│   └── subject.service.ts      # baru: fungsi API CRUD subject
├── app/
│   ├── api/
│   │   └── admin/
│   │       └── subjects/
│   │           ├── route.ts            # GET/POST proxy
│   │           └── [id]/
│   │               ├── route.ts        # GET/PATCH/DELETE proxy
│   │               └── [id]/           # (opsional) detail page
│   └── admin/
│       └── subjects/
│           └── page.tsx                # baru: halaman CRUD Mata Pelajaran
├── components/
│   └── subjects/               # komponen khusus: SubjectTable, SubjectFormDialog
```

#### 6.1 `src/lib/validations.ts`

```ts
export const SubjectSchema = z.object({
  name: z.string().min(2, 'Nama mata pelajaran minimal 2 karakter'),
  code: z.string().min(1, 'Kode wajib diisi').optional().or(z.literal('')),
  isActive: z.boolean().default(true),
});

export type SubjectInput = z.infer<typeof SubjectSchema>;

export const ListSubjectsQuerySchema = z.object({
  search: z.string().optional(),
  isActive: z.union([z.literal('true'), z.literal('false')]).optional(),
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
  meta: { page: number; limit: number; total: number };
}
```

#### 6.2 `src/services/subject.service.ts`

Fungsi: `listSubjects`, `getSubject`, `createSubject`, `updateSubject`, `deleteSubject`, menggunakan axios instance baseURL `''` (ikuti pola `verification.service.ts`).

#### 6.3 Proxy Route (`src/app/api/admin/subjects/route.ts` dan `[id]/route.ts`)

Server-side proxy dengan token dari cookies (ikuti pola `verification-submissions/route.ts`):
- `GET` / `POST` di `route.ts`.
- `GET` / `PATCH` / `DELETE` di `[id]/route.ts`.
- Forward header `Authorization: Bearer <accessToken>`.
- Kembalikan status & body dari backend.

#### 6.4 Halaman `src/app/admin/subjects/page.tsx`

Halaman client (`'use client'`), dilindungi oleh `AdminLayout`:
- Tabel daftar subject: kolom Nama, Kode, Status Aktif (badge), Tanggal Dibuat, Aksi (Ubah / Hapus).
- Tombol "Tambah Mata Pelajaran" buka dialog/form.
- Form create/edit: field Nama (wajib), Kode (opsional), Toggle Aktif/Tidak Aktif.
- Validasi client-side dengan Zod sebelum submit.
- Konfirmasi hapus (dialog konfirmasi).
- Pagination + pencarian (search) + filter isActive.
- Loading state (`Skeleton`), empty state ("Tidak ada mata pelajaran."), error handling.
- Toast/notifikasi sukses/gagal setelah aksi CRUD.

### 7. Navigasi & Proteksi Route
- Halaman di bawah `src/app/admin/` -> otomatis dilindungi `AdminLayout` (role `ADMIN`).
- Tambah entri navigasi "Mata Pelajaran" untuk admin (hanya ditampilkan jika `session.user.role === 'ADMIN'`).

### 8. Data Seed (opsional, disarankan)
Tambah seeder subject di `prisma/seed.subjects.ts` atau gabungkan ke `seed.bookings.ts`:
- Matematika (MTH)
- Bahasa Inggris (ENG)
- Bahasa Indonesia (IND)
- IPA (SCI)
- IPS (SOC)
- Bahasa Arab (ARB)
- Informatika (INF)

Seeder harus idempotent (cek `name` atau `code` sebelum create).

### 9. Urutan Pengerjaan
1. Backend: tambah model `Subject` ke schema, migration, generate client.
2. Backend: buat DTO, exception, service, controller, module, spec.
3. Backend: registrasi `SubjectsModule` di `AppModule`.
4. Backend: jalankan lint, build, test.
5. Frontend: tambah skema zod di `validations.ts`.
6. Frontend: buat `subject.service.ts`.
7. Frontend: buat proxy route `api/admin/subjects` dan `api/admin/subjects/[id]`.
8. Frontend: buat halaman `admin/subjects/page.tsx` + komponen form/tabel.
9. Hubungkan navigasi admin.
10. Uji manual sebagai ADMIN: create, edit, delete, filter, pagination.

### 10. Catatan Desain
- Ikuti `DESIGN.md`: tombol primary biru kobalt (`#0064E0`), badge status (`badge-success` untuk aktif, `badge-neutral` untuk nonaktif), tabel dengan radius 16px, form input radius 8px.
- Semua teks dalam bahasa Indonesia.
- Konfirmasi sebelum menghapus subject.
- Subject yang masih digunakan oleh booking/tutor sebaiknya di-soft-delete (`isActive = false`) daripada hard-delete, untuk menjaga integritas data.
