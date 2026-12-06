export type TeacherDetailDay =
  | 'SENIN'
  | 'SELASA'
  | 'RABU'
  | 'KAMIS'
  | 'JUMAT'
  | 'SABTU'
  | 'MINGGU';

export type TeacherDetailJenjang = 'SD' | 'SMP' | 'SMA_SMK';

export type TeacherDetailType = 'LULUSAN' | 'PROFESIONAL' | null;

export interface TeacherDetailSubject {
  subjectId: string;
  name: string;
  jenjang: TeacherDetailJenjang;
}

export interface TeacherDetailAvailability {
  day: TeacherDetailDay;
  date: string | null;
  startTime: string;
  endTime: string;
}

export interface TeacherDetail {
  id: string;
  name: string;
  teacherType: TeacherDetailType;
  bio: string | null;
  education: string | null;
  experience: string | null;
  hourlyRate: number | null;
  areaLabel: string | null;
  serviceRadiusKm: number;
  verificationStatus: string;
  verifiedAt: string | null;
  subjects: TeacherDetailSubject[];
  availabilities: TeacherDetailAvailability[];
  distanceKm?: number;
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
  day: TeacherDetailDay;
  slots: DateAvailabilitySlot[];
}

export interface DateAvailabilityResponse {
  data: DateAvailability;
}