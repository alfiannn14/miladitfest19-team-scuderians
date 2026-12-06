import type { MatchJenjang } from './teacher-match-request.dto.js';

export type MatchDay =
  | 'SENIN'
  | 'SELASA'
  | 'RABU'
  | 'KAMIS'
  | 'JUMAT'
  | 'SABTU'
  | 'MINGGU';

export interface TeacherMatchSubject {
  subjectId: string;
  name: string;
  jenjang: MatchJenjang;
}

export interface TeacherMatchAvailability {
  day: MatchDay;
  date: string | null;
  startTime: string;
  endTime: string;
}

export interface TeacherMatchDetail {
  id: string;
  name: string;
  teacherType: 'LULUSAN' | 'PROFESIONAL' | null;
  bio: string | null;
  education: string | null;
  experience: string | null;
  hourlyRate: number | null;
  areaLabel: string | null;
  serviceRadiusKm: number;
  verificationStatus: string;
  verifiedAt: string | null;
  subjects: TeacherMatchSubject[];
  availabilities: TeacherMatchAvailability[];
}

export interface TeacherMatchData {
  teacher: TeacherMatchDetail;
  distanceKm: number;
}

export interface TeacherMatchResponse {
  data: TeacherMatchData;
}
