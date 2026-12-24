/** Paginated list returned by the backend (see docs/adr/0007-convenciones-de-la-api-rest.md). */
export interface PageResponse<T> {
  content: T[];
  /** Zero-based. */
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
