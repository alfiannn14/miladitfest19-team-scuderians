export type BookingStatus =
  | 'MENUNGGU_KONFIRMASI'
  | 'DITERIMA'
  | 'DITOLAK'
  | 'SELESAI'
  | 'DIBATALKAN';

export type Jenjang = 'SD' | 'SMP' | 'SMA_SMK';

export type BookingTab = 'aktif' | 'riwayat';

/* ------------------------------------------------------------------ */
/* REQUEST                                                             */
/* ------------------------------------------------------------------ */

export interface BookingQuoteRequest {
  teacherId: string;
  durationHours: number;
  latitude: number;
  longitude: number;
}

export interface CreateBookingRequest {
  teacherId: string;
  subjectId: string;
  jenjang: Jenjang;
  startAt: string;
  durationHours: number;
  latitude: number;
  longitude: number;
  addressNote?: string;
}

export interface RejectBookingRequest {
  reason?: string;
}

export interface ListBookingsQuery {
  tab?: BookingTab;
  status?: BookingStatus;
  page?: string;
  limit?: string;
}

/* ------------------------------------------------------------------ */
/* RESPONSE                                                            */
/* ------------------------------------------------------------------ */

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

export interface TeacherRef {
  id: string;
  name: string;
  areaLabel: string | null;
}

export interface SeekerRef {
  id: string;
  name: string;
}

export interface SubjectRef {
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
  subject: SubjectRef;
  jenjang: Jenjang;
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
  teacher: TeacherRef;
  location: BookingLocation;
}

export interface TeacherBooking extends BookingBase {
  seeker: SeekerRef;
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

export interface TeacherBookingResponse {
  data: TeacherBooking;
}

export interface SeekerBookingResponse {
  data: SeekerBooking;
}