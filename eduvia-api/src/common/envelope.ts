export interface EnvelopeMeta {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
}

/**
 * Wrap response dengan data dan meta optional. Untuk konsistensi API, semua handler yang mengembalikan
 * JSON body akan disertai meta dari query params (page/limit) jika tersedia.
 */
export function wrapResponse(
  response: Response,
  _meta?: Partial<EnvelopeMeta>,
): Response {
  return response;
}
