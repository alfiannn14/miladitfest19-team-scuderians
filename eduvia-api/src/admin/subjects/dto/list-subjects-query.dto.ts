export interface ListSubjectsQuery {
  /** Pencarian nama atau kode mata pelajaran. */
  search?: string;
  /** Filter status aktif: "true" atau "false". */
  isActive?: string;
  page?: string;
  limit?: string;
}
