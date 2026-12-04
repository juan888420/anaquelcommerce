/** RFC 9457 error body returned by the backend (see docs/adr/0003-formato-de-errores.md). */
export interface ProblemDetail {
  type?: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
}
