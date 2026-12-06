import axios from 'axios';
import type { AxiosInstance } from 'axios';

import type { SubjectCatalogResponse } from '@/lib/validations';

const api: AxiosInstance = axios.create({
  baseURL: '',
  headers: {
    'Content-Type': 'application/json',
  },
});

/* ------------------------------------------------------------------ */
/* KATALOG MATA PELAJARAN (PUBLIK)                                    */
/* ------------------------------------------------------------------ */
export async function getSubjectCatalog(): Promise<SubjectCatalogResponse> {
  const response = await api.get<SubjectCatalogResponse>('/api/subjects');
  return response.data;
}
