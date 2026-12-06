---
version: 1.0
name: EduVia Design System
description: Design system untuk platform web pencarian, pemesanan, dan pengelolaan tutor privat/bimbingan belajar anak. Mengadaptasi karakter visual premium modern SaaS/EdTech (Linear, Stripe, Notion) dengan alur layanan on-demand seperti Gojek, Grab, dan Maxim.
product: EduVia
platform: Web application
---

# EduVia — Design System

## 1. Overview

EduVia adalah platform pencarian dan pemesanan tutor privat untuk anak. Orang tua dapat menemukan tutor berdasarkan mata pelajaran, lokasi, jadwal, metode belajar, jenjang pendidikan, tarif, dan rating. Pengalaman utama dirancang menyerupai aplikasi layanan on-demand: pengguna mencari layanan, membandingkan penyedia, melihat lokasi/ketersediaan, memesan sesi, membayar, lalu memantau status pesanan.

Desain menggabungkan:

- **Kepercayaan dan profesionalitas** untuk meyakinkan orang tua dalam memilih tutor.
- **Keramahan dan aksesibilitas** agar mudah dipahami oleh keluarga dan tetap terasa menyenangkan bagi anak.
- **Kecepatan alur pemesanan** seperti aplikasi transportasi/layanan on-demand.
- **Visual premium modern**: kanvas abu sangat muda, tipografi bersih, ruang kosong luas, kartu membulat, dan aksen biru.

### Prinsip utama

1. Cari tutor harus menjadi aksi paling mudah ditemukan.
2. Informasi penting tutor (foto, nama, verifikasi, rating, mata pelajaran, pengalaman, tarif, dan jarak) harus mudah dipindai.
3. Harga, jadwal, lokasi, dan metode belajar ditampilkan secara transparan sebelum konfirmasi.
4. Status pesanan harus konsisten di seluruh halaman.
5. Gunakan ilustrasi atau ikon edukasi secukupnya; hindari tampilan terlalu kekanak-kanakan.
6. Jangan menampilkan informasi pribadi anak secara berlebihan.

## 2. Brand & Visual Direction

**Nama produk:** EduVia  
**Kategori:** Tutor discovery, tutoring marketplace, education service management  
**Karakter brand:** terpercaya, modern, ramah, praktis, edukatif, responsif.

### Gaya visual

- Kanvas dominan abu sangat muda dengan permukaan putih.
- Biru sebagai warna aksi utama dan identitas layanan.
- Teks utama berwarna navy/ink.
- Kartu menggunakan radius 14–20px.
- Tombol utama berbentuk pill.
- Ikon menggunakan gaya outline sederhana dan konsisten.
- Foto tutor menggunakan crop rapi, pencahayaan natural, dan latar yang tidak ramai.
- Peta dan penanda lokasi digunakan pada halaman pencarian tutor berbasis area.

## 3. Color Tokens

### Brand & action

| Token          | Hex       | Penggunaan                                     |
| -------------- | --------- | ---------------------------------------------- |
| `primary`      | `#2563EB` | CTA pemesanan, aksi utama, tautan aktif        |
| `primary-deep` | `#1D4ED8` | Hover/pressed state, aksen biru gelap          |
| `primary-soft` | `#EFF6FF` | Latar informasi dan selected surface           |
| `on-primary`   | `#FFFFFF` | Teks dan ikon di atas tombol biru              |
| `accent`       | `#06B6D4` | Aksen sekunder, sorotan, grafik                |
| `accent-soft`  | `#CFFAFE` | Latar aksen ringan                             |
| `ink-button`   | `#0F172A` | CTA sekunder bergaya marketing bila diperlukan |

### Surface

| Token           | Hex       | Penggunaan                                 |
| --------------- | --------- | ------------------------------------------ |
| `background`    | `#F8FAFC` | Latar utama halaman                        |
| `canvas`        | `#F8FAFC` | Alias latar utama                          |
| `surface`       | `#FFFFFF` | Permukaan kartu dan panel                  |
| `surface-soft`  | `#F1F5F9` | Search field, panel filter, kartu sekunder |
| `surface-blue`  | `#EFF6FF` | Panel edukasi dan sorotan ringan           |
| `hairline`      | `#E2E8F0` | Border input dan divider                   |
| `hairline-soft` | `#EEF2F7` | Border kartu dan pemisah halus             |

### Text

| Token           | Hex       | Penggunaan                    |
| --------------- | --------- | ----------------------------- |
| `ink-deep`      | `#0F172A` | Heading dan teks utama        |
| `ink`           | `#0F172A` | Body text                     |
| `charcoal`      | `#334155` | Teks sekunder                 |
| `slate`         | `#475569` | Label dan deskripsi           |
| `steel`         | `#64748B` | Caption dan helper text       |
| `ink-soft`      | `#64748B` | Alias teks sekunder           |
| `stone`         | `#94A3B8` | Placeholder dan teks nonaktif |
| `disabled-text` | `#CBD5E1` | Teks disabled                 |

### Semantic

| Token             | Hex       | Penggunaan                                         |
| ----------------- | --------- | -------------------------------------------------- |
| `success`         | `#16A34A` | Tutor terverifikasi, pembayaran berhasil, tersedia |
| `success-bg`      | `#DCFCE7` | Latar status berhasil                              |
| `attention`       | `#D97706` | Perlu perhatian, jadwal hampir penuh               |
| `warning`         | `#F59E0B` | Promo dan pengingat                                |
| `warning-bg`      | `#FEF3C7` | Latar peringatan                                   |
| `critical`        | `#DC2626` | Gagal, dibatalkan, error                           |
| `critical-strong` | `#DC2626` | Border error dan pesan validasi                    |
| `critical-bg`     | `#FEE2E2` | Latar error                                        |

**Aturan warna:** biru digunakan secara terarah untuk tindakan utama, bukan sebagai warna latar semua komponen. Warna status hanya digunakan untuk menyampaikan makna status yang jelas.

## 4. Typography

### Font family

Gunakan **Inter** (dimuat via `next/font/google`). Fallback: `Optimistic VF`, `Montserrat`, `Helvetica`, `Arial`, `Noto Sans`, sans-serif.

| Token          | Size | Weight | Line height | Penggunaan                |
| -------------- | ---: | -----: | ----------: | ------------------------- |
| `hero-display` | 64px |    500 |        1.16 | Hero landing page         |
| `display-lg`   | 48px |    500 |        1.17 | Judul halaman utama       |
| `heading-lg`   | 36px |    500 |        1.28 | Judul bagian              |
| `heading-md`   | 28px |    300 |        1.21 | Subjudul editorial        |
| `heading-sm`   | 24px |    500 |        1.25 | Judul kartu dan panel     |
| `subtitle-lg`  | 18px |    700 |        1.44 | Penekanan dan judul kecil |
| `subtitle-md`  | 18px |    400 |        1.44 | Lead paragraph            |
| `body-md-bold` | 16px |    700 |        1.50 | Informasi penting         |
| `body-md`      | 16px |    400 |        1.50 | Teks utama                |
| `body-sm-bold` | 14px |    700 |        1.43 | Label, tab, tombol        |
| `body-sm`      | 14px |    400 |        1.43 | Deskripsi dan helper      |
| `caption-bold` | 12px |    700 |        1.33 | Badge dan label ringkas   |
| `caption`      | 12px |    400 |        1.33 | Metadata dan timestamp    |
| `button-md`    | 14px |    700 |        1.43 | Label tombol              |
| `link-md`      | 16px |    700 |        1.50 | Link navigasi             |

### Typography rules

- Gunakan maksimal tiga tingkat hierarki yang dominan dalam satu area.
- Pastikan harga, rating, nama tutor, dan status mudah dipindai.
- Jangan menggunakan caption 12px untuk informasi penting seperti harga atau jadwal.
- Gunakan line-height body minimal 1.5 untuk keterbacaan.

## 5. Spacing & Layout

### Spacing tokens

| Token        | Value |
| ------------ | ----: |
| `xxs`        |   4px |
| `xs`         |   8px |
| `sm`         |  10px |
| `md`         |  12px |
| `base`       |  16px |
| `lg`         |  20px |
| `xl`         |  24px |
| `xxl`        |  32px |
| `xxxl`       |  40px |
| `section-sm` |  48px |
| `section`    |  64px |
| `section-lg` |  80px |
| `hero`       | 120px |

Gunakan kelipatan 4px. Jarak 8px dan 16px menjadi ritme utama untuk komponen operasional.

### Grid & container

- Desktop content max-width: 1280px.
- Desktop page gutter: 32–48px.
- Tablet gutter: 24px.
- Mobile gutter: 16–20px.
- Gunakan grid 12 kolom untuk layout desktop yang kompleks.
- Halaman pencarian dapat menggunakan dua kolom: daftar tutor dan peta/filter.
- Halaman detail tutor dapat menggunakan dua kolom: profil dan panel booking.
- Form pemesanan disusun satu kolom agar urutannya jelas.

### Whitespace

Gunakan ruang kosong yang cukup di antara bagian halaman. Hindari menumpuk terlalu banyak filter, badge, dan informasi dalam satu kartu. Informasi tambahan dapat ditempatkan dalam tab, accordion, atau detail lanjutan.

## 6. Radius & Elevation

### Radius scale

| Token     |  Value | Penggunaan                 |
| --------- | -----: | -------------------------- |
| `xs`      |    2px | Detail mikro               |
| `sm`      |    4px | Tag kecil                  |
| `md`      |    6px | Thumbnail                  |
| `lg`      |    8px | Input dan opsi form        |
| `xl`      |   16px | Kartu standar              |
| `xxl`     |   24px | Kartu profil/booking besar |
| `xxxl`    |   32px | Hero dan promo card        |
| `feature` |   40px | Panel visual unggulan      |
| `full`    |  100px | Tombol, chip, badge        |
| `circle`  | 9999px | Avatar dan tombol ikon     |

### Elevation

| Level | Treatment                         | Penggunaan            |
| ----- | --------------------------------- | --------------------- |
| 0     | Tanpa shadow, border halus        | Kartu standar         |
| 1     | Shadow sangat halus               | Dropdown dan popover  |
| 2     | `0 1px 4px rgba(20,22,26,.16)`    | Panel booking sticky  |
| 3     | Shadow lebih tegas dan terkontrol | Modal di atas halaman |

Jangan memberi shadow berat pada semua kartu. Gunakan border dan perbedaan surface untuk membangun hierarki.

## 7. Core Components

### 7.1 Buttons

**`button-primary`**

- Background: `primary`
- Text: `on-primary`
- Radius: `full`
- Padding: `14px 30px`
- Height efektif: minimal 44px
- Penggunaan: Cari tutor, Pesan sekarang, Konfirmasi booking, Lanjutkan pembayaran.

**`button-primary-pressed`**

- Background: `primary-deep`
- Text: `on-primary`

**`button-primary-disabled`**

- Background: `disabled-text`
- Text: `canvas`
- Tidak dapat diklik.

**`button-secondary`**

- Background: transparent
- Text: `ink-deep`
- Border: `2px solid ink-deep`
- Radius: `full`
- Penggunaan: Lihat profil, Kembali, Batalkan pencarian.

**`button-ghost`**

- Background: transparent
- Border: `2px solid rgba(10,19,23,.12)`
- Radius: `full`
- Penggunaan: aksi tambahan dan sekunder.

**`button-pill-tab`**

- Inactive: putih, teks ink, border hairline.
- Active: deep ink dengan teks putih.
- Penggunaan: Semua, Terdekat, Rating tertinggi, Online, Tatap muka.

**`button-icon-circular`**

- Ukuran: 40×40px; 44×44px pada mobile.
- Radius: circle.
- Penggunaan: notifikasi, chat, favorit, filter, navigasi peta.

### 7.2 Search & filter

**`search-pill`**

- Background: `surface-soft`
- Radius: `full`
- Height: 40–44px
- Placeholder: steel
- Ikon pencarian di sisi kiri.

Field pencarian utama dapat menerima kata kunci seperti nama tutor, mata pelajaran, atau topik belajar.

Filter yang disediakan:

- Mata pelajaran.
- Jenjang/kelas.
- Lokasi atau radius pencarian.
- Harga minimum dan maksimum.
- Rating minimum.
- Pengalaman tutor.
- Metode belajar: online atau tatap muka.
- Ketersediaan hari dan jam.

Filter aktif ditampilkan sebagai removable chips. Sediakan aksi **Reset filter**.

### 7.3 Tutor card — `tutor-card`

Kartu hasil pencarian harus memuat:

- Foto/avatar tutor.
- Nama lengkap.
- Badge verifikasi jika sudah diverifikasi.
- Rating dan jumlah ulasan.
- Mata pelajaran yang diajar.
- Jenjang yang dilayani.
- Pengalaman mengajar.
- Metode belajar.
- Lokasi/jarak untuk sesi tatap muka.
- Tarif per jam.
- CTA **Lihat profil** dan/atau **Pesan**.

Style:

- Background putih.
- Radius 16–24px.
- Border `1px solid hairline-soft`.
- Padding 20–24px.
- Foto tutor berbentuk persegi membulat atau lingkaran.
- Tarif menggunakan `subtitle-lg` atau `body-md-bold`.
- Status verifikasi menggunakan `badge-success`.

Jangan menampilkan rating tanpa jumlah ulasan jika jumlah ulasan tersedia.

### 7.4 Tutor profile — `tutor-profile-header`

Bagian profil tutor menampilkan:

- Foto profil yang lebih besar.
- Nama dan badge verifikasi.
- Rating, jumlah ulasan, dan jumlah sesi (jika datanya tersedia).
- Ringkasan pengalaman dan pendidikan/sertifikasi yang relevan.
- Mata pelajaran dan jenjang.
- Tarif dan metode belajar.
- Area layanan atau lokasi.
- Tombol favorit, chat, dan booking.

Bagian detail dapat dibagi menjadi tab:

1. Tentang tutor.
2. Mata pelajaran.
3. Pengalaman dan kualifikasi.
4. Ulasan.
5. Jadwal.

### 7.5 Booking summary — `booking-summary`

Ringkasan pemesanan menampilkan:

- Nama tutor.
- Mata pelajaran.
- Jenjang/kelas anak.
- Tanggal dan jam sesi.
- Durasi.
- Metode belajar.
- Lokasi atau tautan kelas online.
- Tarif per jam.
- Biaya tambahan (jika ada).
- Diskon (jika ada).
- Total pembayaran.

CTA utama: **Konfirmasi dan lanjutkan pembayaran**.

Harga harus transparan. Jangan menyembunyikan biaya tambahan sampai langkah terakhir.

### 7.6 Schedule picker — `schedule-picker`

- Kalender dengan navigasi bulan.
- Hari tersedia dibedakan dengan warna/status.
- Slot waktu ditampilkan dalam pilihan yang mudah disentuh.
- Slot penuh dinonaktifkan.
- Slot terpilih menggunakan border 2px deep cobalt dan latar `primary-soft`.
- Tampilkan zona waktu bila relevan.

### 7.7 Map & location — `tutor-map`

- Peta digunakan untuk tutor tatap muka dan pencarian berdasarkan radius.
- Pin tutor menampilkan avatar atau indikator ringkas.
- Kartu tutor dan pin peta harus saling terhubung.
- Tampilkan estimasi jarak hanya jika data lokasi mendukung.
- Jangan menampilkan alamat rumah tutor secara penuh sebelum diperlukan dan diizinkan.
- Sediakan tampilan daftar sebagai alternatif peta.

### 7.8 Chat — `chat-panel`

- Bubble pesan berbeda jelas antara pengguna dan tutor.
- Tampilkan timestamp dengan gaya caption.
- Status terkirim/terbaca tidak boleh mendominasi.
- Sediakan indikator pesan baru.
- Lampiran dan informasi jadwal dapat ditampilkan sebagai message card.
- Lindungi nomor telepon dan data pribadi sampai dibutuhkan oleh alur layanan.

### 7.9 Status badges

| Component            | Warna   | Label contoh                                 |
| -------------------- | ------- | -------------------------------------------- |
| `badge-success`      | Hijau   | Terverifikasi, Tersedia, Pembayaran berhasil |
| `badge-attention`    | Amber   | Menunggu konfirmasi, Segera dimulai          |
| `badge-promo-yellow` | Kuning  | Promo, Diskon                                |
| `badge-critical`     | Merah   | Dibatalkan, Gagal, Tidak tersedia            |
| `badge-neutral`      | Abu-abu | Selesai, Diarsipkan                          |

Status pesanan yang disarankan:

- Menunggu pembayaran.
- Menunggu konfirmasi tutor.
- Dikonfirmasi.
- Akan dimulai.
- Sedang berlangsung.
- Selesai.
- Dibatalkan.
- Pembayaran gagal/refund diproses.

Gunakan label dan teks, bukan warna saja, untuk menyampaikan status.

### 7.10 Promo banner — `promo-banner`

- Background deep ink atau primary-soft.
- Radius 24–32px.
- Teks singkat dan jelas.
- CTA langsung menuju detail promo.
- Hindari banner promosi yang menutupi fungsi pencarian.

### 7.11 Form inputs

**`text-input`**

- Background putih.
- Text ink.
- Border `1px solid hairline`.
- Radius 8px.
- Padding 12px.
- Height 44px.

**`text-input-focused`**

- Border `2px solid fb-blue`.

**`text-input-error`**

- Border `1px solid critical-strong`.
- Pesan error ditampilkan di bawah field.

Form harus memiliki label permanen, helper text bila diperlukan, validasi yang jelas, dan pesan error yang menjelaskan cara memperbaiki input.

### 7.12 Empty, loading & error states

- **Loading:** skeleton yang mengikuti bentuk kartu/daftar sebenarnya.
- **Empty search:** ilustrasi ringan, pesan “Tutor belum ditemukan”, dan tombol reset filter.
- **No schedule:** jelaskan bahwa tutor belum memiliki slot pada tanggal tersebut; tawarkan tanggal lain.
- **Network error:** pesan singkat dan tombol coba lagi.
- **Payment error:** jelaskan status transaksi dan langkah selanjutnya; jangan mengasumsikan pembayaran berhasil.

## 8. Main Application Screens

### 8.1 Landing / Beranda

Tujuan: mengarahkan orang tua untuk mulai mencari tutor.

Urutan konten:

1. Top navigation dengan logo EduVia, Cari Tutor, Pesanan, Chat, Profil.
2. Hero headline, misalnya **“Temukan tutor terbaik untuk perjalanan belajar anak.”**
3. Search bar besar: mata pelajaran, lokasi, jenjang.
4. Kategori populer: Matematika, Bahasa Inggris, IPA, Calistung.
5. Tutor rekomendasi.
6. Cara kerja EduVia dalam 3 langkah.
7. Promo atau paket belajar.
8. Testimoni orang tua.
9. FAQ dan footer.

### 8.2 Cari Tutor

Tujuan: menemukan tutor yang sesuai kebutuhan.

Layout desktop:

- Header pencarian dan ringkasan hasil.
- Panel filter di sisi kiri.
- Daftar tutor di area utama.
- Peta opsional di sisi kanan atau mode toggle Daftar/Peta.

Informasi hasil:

- Jumlah tutor ditemukan.
- Sortir: relevansi, rating, harga terendah, terdekat.
- Tutor card.
- Pagination atau load more.

### 8.3 Detail Tutor

Urutan:

1. Breadcrumb.
2. Header profil tutor.
3. Ringkasan rating, pengalaman, dan mata pelajaran.
4. Tentang tutor.
5. Kualifikasi dan pengalaman.
6. Mata pelajaran dan jenjang.
7. Ulasan orang tua.
8. Jadwal tersedia.
9. Panel booking sticky pada desktop.

### 8.4 Booking

Langkah pemesanan:

1. Pilih mata pelajaran dan jenjang.
2. Pilih metode online/tatap muka.
3. Pilih tanggal, waktu, dan durasi.
4. Isi kebutuhan belajar anak secukupnya.
5. Tinjau ringkasan biaya.
6. Konfirmasi pesanan.
7. Lanjutkan pembayaran.

Tampilkan indikator langkah (stepper) dan kemampuan kembali tanpa menghapus data yang sudah diisi.

### 8.5 Pesanan

Tab yang disarankan:

- Aktif.
- Menunggu.
- Selesai.
- Dibatalkan.

Setiap booking card menampilkan tutor, mata pelajaran, jadwal, total biaya, dan status.

### 8.6 Chat

- Daftar percakapan di sisi kiri pada desktop.
- Panel percakapan di sisi kanan.
- Informasi sesi berikutnya dapat muncul sebagai ringkasan.
- Pada mobile, daftar chat dan detail chat menjadi halaman terpisah.

### 8.7 Profil pengguna

Bagian:

- Informasi orang tua/wali.
- Profil anak/jenjang (data minimum yang diperlukan).
- Alamat layanan tersimpan.
- Metode pembayaran.
- Riwayat transaksi.
- Pengaturan notifikasi.
- Keamanan dan privasi.

### 8.8 Dashboard tutor (bila platform menyediakan akun tutor)

Bagian:

- Ringkasan sesi dan pendapatan.
- Permintaan booking.
- Kalender ketersediaan.
- Profil dan mata pelajaran.
- Ulasan.
- Chat dengan orang tua.
- Riwayat sesi dan pembayaran.

## 9. Navigation

### Desktop

Top navigation sticky, tinggi sekitar 64–72px:

- Logo EduVia di kiri.
- Menu: Beranda, Cari Tutor, Pesanan, Chat.
- Search shortcut bila diperlukan.
- Notifikasi dan avatar profil di kanan.

### Mobile

- Logo dan ikon notifikasi di header.
- Navigasi bawah: Beranda, Cari, Pesanan, Chat, Profil.
- Target sentuh minimal 44×44px.
- Filter dan detail booking menggunakan bottom sheet bila sesuai.
- CTA booking dapat menjadi sticky bottom action pada halaman detail tutor.

## 10. Responsive Behavior

| Breakpoint   |       Width | Behavior                                                        |
| ------------ | ----------: | --------------------------------------------------------------- |
| Mobile small |     < 480px | Satu kolom, bottom navigation, filter dalam drawer/bottom sheet |
| Mobile large |   480–767px | Satu kolom, kartu lebih lapang, filter tetap collapsible        |
| Tablet       |  768–1023px | Dua kolom bila memungkinkan, peta dapat menjadi mode terpisah   |
| Desktop      | 1024–1359px | Sidebar filter + daftar tutor, panel booking sticky             |
| Wide desktop |    ≥ 1360px | Container lebih lebar, daftar dan peta dapat berdampingan       |

### Responsive rules

- Hero desktop dapat menggunakan 64px; mobile turun ke 36px atau 24px sesuai ruang.
- Tutor card pada mobile menjadi satu kolom dan seluruh CTA tetap terlihat.
- Panel booking desktop berada di sisi kanan; pada mobile menjadi sticky bottom CTA dan ringkasan dapat dibuka.
- Peta tidak boleh menjadi satu-satunya cara menemukan tutor; daftar tetap tersedia.
- Filter desktop berupa sidebar; mobile berupa drawer/bottom sheet.
- Tabel transaksi pada mobile berubah menjadi kartu ringkas.

## 11. Accessibility & Interaction

- Kontras teks dan background harus memadai.
- Jangan menggunakan warna sebagai satu-satunya pembeda status.
- Semua field memiliki label yang jelas.
- Semua tombol dan kontrol dapat diakses melalui keyboard.
- Focus state harus terlihat.
- Gambar tutor memiliki alt text yang sesuai.
- Ukuran target sentuh minimal 44×44px jika memungkinkan.
- Pesan error harus menjelaskan masalah dan solusi.
- Jangan menggunakan animasi yang mengganggu; transisi umum 150–250ms ease-out.
- Accordion dapat menggunakan 300ms ease-in-out.
- Pastikan urutan heading dan landmark semantik konsisten.

## 12. Content & Microcopy

Gunakan bahasa Indonesia yang:

- Ramah, jelas, dan tidak menggurui.
- Mengutamakan tindakan yang spesifik.
- Mudah dipahami orang tua.
- Tidak menjanjikan hasil akademik yang tidak dapat dijamin.

Contoh microcopy:

- Search placeholder: “Cari mata pelajaran atau nama tutor”
- Location placeholder: “Masukkan kota atau area”
- Empty state: “Tutor belum ditemukan. Coba ubah filter pencarian.”
- Booking CTA: “Pilih jadwal”
- Confirmation CTA: “Konfirmasi pemesanan”
- Waiting state: “Menunggu konfirmasi tutor”
- Success state: “Pesanan berhasil dibuat”
- Payment helper: “Periksa kembali ringkasan biaya sebelum membayar.”

## 13. Do's and Don'ts

### Do

- Gunakan cobalt untuk aksi utama yang berhubungan dengan pencarian dan pemesanan.
- Gunakan kartu tutor yang konsisten agar mudah dibandingkan.
- Tampilkan tarif dan ketersediaan secara transparan.
- Gunakan badge verifikasi hanya jika proses verifikasi benar-benar dilakukan.
- Pertahankan pola navigasi yang konsisten.
- Gunakan foto tutor yang profesional dan representatif.
- Sediakan mode daftar sebagai alternatif peta.
- Buat alur booking singkat dan mudah ditinjau ulang.

### Don't

- Jangan memenuhi halaman dengan banyak warna aksen.
- Jangan menggunakan tombol dengan bentuk dan radius yang berubah-ubah.
- Jangan menyembunyikan biaya tambahan.
- Jangan membuat rating atau status verifikasi fiktif.
- Jangan menampilkan alamat pribadi secara terbuka.
- Jangan menggunakan teks kecil untuk informasi penting.
- Jangan menjadikan peta sebagai satu-satunya cara pencarian.
- Jangan menggunakan elemen dekoratif yang mengurangi keterbacaan.

## 14. Design Tokens Quick Reference

```css
:root {
  /* Brand */
  --color-primary: #2563eb;
  --color-primary-deep: #1d4ed8;
  --color-primary-soft: #eff6ff;
  --color-on-primary: #ffffff;
  --color-accent: #06b6d4;
  --color-accent-soft: #cffafe;

  /* Surface */
  --color-background: #f8fafc;
  --color-canvas: #f8fafc;
  --color-surface: #ffffff;
  --color-surface-soft: #f1f5f9;
  --color-hairline: #e2e8f0;
  --color-hairline-soft: #eef2f7;

  /* Text */
  --color-ink-deep: #0f172a;
  --color-ink: #0f172a;
  --color-charcoal: #334155;
  --color-steel: #64748b;
  --color-stone: #94a3b8;

  /* Semantic */
  --color-success: #16a34a;
  --color-success-bg: #dcfce7;
  --color-attention: #d97706;
  --color-warning: #f59e0b;
  --color-warning-bg: #fef3c7;
  --color-critical: #dc2626;
  --color-critical-bg: #fee2e2;

  /* Radius */
  --radius-input: 10px;
  --radius-card: 14px;
  --radius-panel: 20px;
  --radius-pill: 100px;
  --radius-circle: 9999px;

  /* Spacing */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-10: 40px;
  --space-12: 48px;
  --space-16: 64px;

  /* Typography */
  --font-family: var(--font-inter), "Optimistic VF", "Montserrat", Helvetica, Arial, sans-serif;
  --text-body: 16px;
  --text-small: 14px;
  --text-caption: 12px;
}
```

## 15. Implementation Notes

- Token di dokumen ini adalah pedoman visual; sesuaikan implementasi dengan framework dan komponen aktual.
- Data tutor, rating, verifikasi, lokasi, harga, jadwal, dan status harus berasal dari data aplikasi yang valid.
- Gunakan komponen reusable untuk tombol, badge, tutor card, filter, booking summary, dan status pesanan.
- Pisahkan state visual (loading, empty, error, success, disabled) untuk setiap komponen interaktif.
- Pastikan desain mobile diuji pada alur pencarian, pemilihan jadwal, booking, pembayaran, dan chat.
- Identitas visual Meta-inspired di sini merupakan referensi gaya desain, bukan afiliasi atau klaim hubungan resmi dengan Meta.
