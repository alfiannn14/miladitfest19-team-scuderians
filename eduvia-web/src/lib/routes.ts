export const ROUTES = {
  beranda: '/',
  masuk: '/masuk',
  daftar: '/daftar',
  tidakDiizinkan: '/tidak-diizinkan',

  pencari: {
    cari: '/cari',
    detailPengajar: (teacherId: string) => `/cari/pengajar/${teacherId}`,
    pesan: (teacherId: string) => `/pesan/${teacherId}`,
    pesanan: (tab: 'aktif' | 'riwayat' = 'aktif') => `/pesanan?tab=${tab}`,
    detailPesanan: (bookingId: string) => `/pesanan/${bookingId}`,
  },

  pengajar: {
    dashboard: '/pengajar',
    profil: '/pengajar/profil',
    bidangAjar: '/pengajar/bidang-ajar',
    tarif: '/pengajar/tarif',
    jadwal: '/pengajar/jadwal',
    areaLayanan: '/pengajar/area-layanan',
    verifikasi: '/pengajar/verifikasi',
    kirimVerifikasi: '/pengajar/verifikasi/kirim',
    detailVerifikasi: (id: string) => `/pengajar/verifikasi/${id}`,
    permintaan: (tab: 'aktif' | 'riwayat' = 'aktif') =>
      `/pengajar/permintaan?tab=${tab}`,
    detailPermintaan: (bookingId: string) => `/pengajar/permintaan/${bookingId}`,
  },

  admin: {
    dashboard: '/admin',
    verifikasi: '/admin/verifikasi',
    tinjau: (id: string) => `/admin/verifikasi/${id}`,
    pemesanan: '/admin/pemesanan',
    detailPemesanan: (bookingId: string) => `/admin/pemesanan/${bookingId}`,
    akun: '/admin/akun',
  },
} as const;

export type Role = 'PENCARI' | 'PENGAJAR' | 'ADMIN';

export const HOME_BY_ROLE: Record<Role, string> = {
  PENCARI: ROUTES.pencari.cari,
  PENGAJAR: ROUTES.pengajar.dashboard,
  ADMIN: ROUTES.admin.dashboard,
};

export function homeForRole(role: string | null | undefined): string {
  if (role === 'PENGAJAR') return HOME_BY_ROLE.PENGAJAR;
  if (role === 'ADMIN') return HOME_BY_ROLE.ADMIN;
  return HOME_BY_ROLE.PENCARI;
}

/** Path internal yang diizinkan untuk redirect `?next=`. */
export function sanitizeNext(next: string | null): string | null {
  if (!next) return null;
  if (!next.startsWith('/')) return null;
  if (next.startsWith('//')) return null;
  return next;
}