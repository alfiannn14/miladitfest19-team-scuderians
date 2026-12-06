export interface UpdateTeacherProfileRequest {
  teacherType?: 'LULUSAN' | 'PROFESIONAL' | null;
  phone?: string | null;
  bio?: string | null;
  education?: string | null;
  experience?: string | null;
  hourlyRate?: number | null;
  baseLatitude?: number | null;
  baseLongitude?: number | null;
  serviceRadiusKm?: number | null;
  areaLabel?: string | null;
}
