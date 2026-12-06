export type TeacherJenjang = 'SD' | 'SMP' | 'SMA_SMK';

export interface TeacherSubjectInput {
  subjectId: string;
  jenjang: TeacherJenjang;
}

export interface ReplaceTeacherSubjectsRequest {
  items: TeacherSubjectInput[];
}
