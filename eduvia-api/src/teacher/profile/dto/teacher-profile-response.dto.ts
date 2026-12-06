export type SearchRequirement =
  | 'HOURLY_RATE'
  | 'LOCATION'
  | 'SUBJECTS'
  | 'VERIFICATION';

export interface TeacherProfileSubjectDto {
  subjectId: string;
  name: string;
  jenjang: 'SD' | 'SMP' | 'SMA_SMK';
}

export interface TeacherProfileAvailabilityDto {
  day: 'SENIN' | 'SELASA' | 'RABU' | 'KAMIS' | 'JUMAT' | 'SABTU' | 'MINGGU';
  startTime: string;
  endTime: string;
}

export interface TeacherOwnProfile {
  id: string;
  name: string;
  teacherType: 'LULUSAN' | 'PROFESIONAL' | null;
  phone: string | null;
  bio: string | null;
  education: string | null;
  experience: string | null;
  hourlyRate: number | null;
  baseLatitude: number | null;
  baseLongitude: number | null;
  serviceRadiusKm: number;
  areaLabel: string | null;
  verificationStatus: string;
  verifiedAt: string | null;
  subjects: TeacherProfileSubjectDto[];
  availabilities: TeacherProfileAvailabilityDto[];
  isSearchable: boolean;
  missingForSearch: SearchRequirement[];
  createdAt: string;
  updatedAt: string;
}

export interface TeacherProfileResponse {
  data: TeacherOwnProfile;
}

export interface SavedTeacherOwnProfile extends TeacherOwnProfile {
  warnings: string[];
}

export interface TeacherProfileSavedResponse {
  data: SavedTeacherOwnProfile;
}
