import type { TeacherJenjang } from './replace-teacher-subjects-request.dto.js';

export interface TeacherSubjectItem {
  subjectId: string;
  name: string;
  jenjang: TeacherJenjang;
}

export interface TeacherSubjectListResponse {
  data: TeacherSubjectItem[];
}
