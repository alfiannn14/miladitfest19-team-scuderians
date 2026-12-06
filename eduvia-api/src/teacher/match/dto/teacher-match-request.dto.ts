export type MatchJenjang = 'SD' | 'SMP' | 'SMA_SMK';

export interface TeacherMatchRequest {
  jenjang: MatchJenjang;
  subjectId: string;
  latitude: number;
  longitude: number;
  excludeTeacherIds?: string[];
}
