import { HttpErrorResponse } from '@angular/common/http';
import { ProblemDetail } from './problem-detail';

/** Turns a failed request into the text shown to the user. */
export function httpErrorMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return 'Ha ocurrido un error inesperado.';
  }
  if (error.status === 0) {
    return 'No se puede contactar con el servidor.';
  }
  // A 5xx detail describes the server's internals, not something the user can act on.
  if (error.status >= 500) {
    return 'El servicio no está disponible. Inténtalo más tarde.';
  }
  // The body is not guaranteed to be a ProblemDetail: a proxy may answer with HTML or nothing.
  const problem = error.error as Partial<ProblemDetail> | null;
  return problem?.detail ?? `Error ${error.status}`;
}
