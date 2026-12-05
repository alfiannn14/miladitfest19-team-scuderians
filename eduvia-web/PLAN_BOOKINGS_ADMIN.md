# Rencana Pengembangan & Integrasi Halaman Bookings (Admin)
## /eduvia-web

### 1. Latar Belakang
Backend `GET /admin/bookings` sudah tersedia di `/eduvia-api` (modul `BookingModule`, terdaftar di `AppModule`), dibatasi oleh `AuthGuard` + `AdminGuard` (role `ADMIN` saja), dan mendukung filter query `date`, `status`, `teacherId`, `seekerId`, `page`, `limit`. Respons berupa `AdminBookingListResponse` (data + meta pagination).

Tujuan: membangun halaman admin di Next.js untuk memantau daftar pemesanan (bookings) sesuai OpenAPI Spec yang diberikan.

### 2. Endpoint Backend yang Akan Diintegrasi
| Method | Path | Deskripsi | Auth | Role |
|--------|------|-----------|------|------|
| GET | `/admin/bookings` | Daftar pemesanan dengan filter & pagination | Bearer token | ADMIN |

Query parameter yang didukung:
- `date` (string, `YYYY-MM-DD`, zona Asia/Jakarta) — filter `createdAt`
- `status` (`PENDING\|CONFIRMED\|COMPLETED\|CANCELLED`)
- `teacherId` (string)
- `seekerId` (string)
- `page` (string, default `1`)
- `limit` (string, default `10`, max `100`)

### 3. Struktur File Baru di /eduvia-web

```
src/
├── lib/
│   └── validations.ts          # tambah skema zod Booking + tipe respons
├── services/
│   └── booking.service.ts      # baru: fungsi API listBookings
├── app/
│   ├── api/
│   │   └── admin/
│   │       └── bookings/
│   │           └── route.ts    # baru: proxy Next.js -> backend
│   └── admin/
│       └── bookings/
│           └── page.tsx        # baru: halaman daftar pemesanan admin
├── components/
│   └── ui/                     # reuse: Button, Input, Skeleton (sudah ada)
```

### 4. Rincian Implementasi

#### 4.1 `src/lib/validations.ts`
Tambah skema zod untuk query dan tipe respons (sinkron dengan backend DTO):

```ts
export const BookingStatusSchema = z.enum([
  'PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED',
]);

export const ListAdminBookingsQuerySchema = z.object({
  date: z.string().optional(),
  status: BookingStatusSchema.optional(),
  teacherId: z.string().optional(),
  seekerId: z.string().optional(),
  page: z.string().optional().default('1'),
  limit: z.string().optional().default('10'),
});

export type ListAdminBookingsQuery = z.infer<
  typeof ListAdminBookingsQuerySchema
>;

export interface AdminBookingListItem {
  id: string;
  seekerId: string;
  seekerName: string;
  seekerEmail: string;
  teacherId: string;
  teacherName: string;
  teacherEmail: string;
  status: string;
  subject: string | null;
  scheduleAt: string | null;
  createdAt: string;
}

export interface AdminBookingListResponse {
  data: AdminBookingListItem[];
  meta: { page: number; limit: number; total: number };
}
```

Tambah label/status warna sesuai `DESIGN.md` (badge-success untuk CONFIRMED/COMPLETED, badge-critical untuk CANCELLED, badge-attention untuk PENDING).

#### 4.2 `src/services/booking.service.ts`
Buat axios instance (baseURL `''`, reuse pattern `verification.service.ts`):

```ts
export async function listBookings(
  query?: ListAdminBookingsQuery,
): Promise<AdminBookingListResponse> {
  const params = new URLSearchParams();
  if (query?.date) params.set('date', query.date);
  if (query?.status) params.set('status', query.status);
  if (query?.teacherId) params.set('teacherId', query.teacherId);
  if (query?.seekerId) params.set('seekerId', query.seekerId);
  if (query?.page) params.set('page', query.page);
  if (query?.limit) params.set('limit', query.limit);

  const response = await api.get<AdminBookingListResponse>(
    `/api/admin/bookings?${params.toString()}`,
  );
  return response.data;
}
```

Tambah helper `formatDateIndonesia` (sudah ada di `verification.service.ts`, bisa diekspor kembali atau diimport ulang).

#### 4.3 `src/app/api/admin/bookings/route.ts`
Proxy server-side (ikuti pola `verification-submissions/route.ts`):
- Baca `accessToken` dari cookies.
- Jika tidak ada token -> 401.
- Forward `Authorization: Bearer <token>` + query params ke `${API_URL}/admin/bookings`.
- Kembalikan `NextResponse.json(data, { status: apiRes.status })`.

#### 4.4 `src/app/admin/bookings/page.tsx`
Halaman client (`'use client'`):
- Gunakan `useSearchParams` untuk inisialisasi filter (date, status, teacherId, seekerId, page, limit).
- Validasi query dengan `ListAdminBookingsQuerySchema.parse`.
- Panggil `listBookings(validated)`.
- Tampilkan tabel: kolom Tanggal (createdAt), Nama/Email Seeker, Nama/Email Teacher, Status (badge), Subject, Jadwal (scheduleAt), Aksi.
- Pagination: tombol Sebelumnya/Berikutnya, info range data.
- Filter statis: select Status, input tanggal, input teacherId/seekerId (opsional, bisa diinput manual ID).
- Empty state: "Tidak ada pemesanan."
- Loading: `Skeleton`.
- Error: pesan error yang informatif.

### 5. Navigasi & Proteksi Route
- Halaman berada di bawah `src/app/admin/` sehingga otomatis dilindungi oleh `AdminLayout` (cek role `ADMIN`, redirect `/login` jika bukan admin).
- Tambah entri menu di tata letak admin (jika ada sidebar admin) atau di navigasi utama dengan syarat `session.user.role === 'ADMIN'`.
- AdminLayout sudah ada di `src/app/admin/layout.tsx` dan memanggil `me()` dari `auth.service`.

### 6. Urutan Pengerjaan
1. Tambah tipe/skema di `src/lib/validations.ts`.
2. Buat `src/services/booking.service.ts`.
3. Buat proxy route `src/app/api/admin/bookings/route.ts`.
4. Buat halaman `src/app/admin/bookings/page.tsx`.
5. Hubungkan ke navigasi admin.
6. Uji manual dengan login sebagai ADMIN, buka `/admin/bookings`, coba filter tanggal/status.

### 7. Contoh Alur Data
- User login sebagai ADMIN (sudah ada seed `admin@eduvia.com` / `admin123`).
- Buka `/admin/bookings` -> `AdminLayout` memverifikasi role via `me()`.
- Halaman memanggil `/api/admin/bookings` -> proxy ke backend `GET /admin/bookings` dengan token.
- Backend mengembalikan daftar pemesanan + meta pagination.
- Ditampilkan dalam tabel dengan badge status.
