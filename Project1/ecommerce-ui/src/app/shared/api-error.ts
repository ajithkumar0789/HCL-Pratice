import { HttpErrorResponse } from '@angular/common/http';

export function apiError(error: HttpErrorResponse, fallback: string): string {
  const body = error.error;
  if (error.status === 0) return 'Unable to reach the server. Try again.';
  if (error.status === 401) return 'Your session has expired. Sign in again.';
  if (error.status === 403) return 'You do not have permission to do this.';
  if (error.status >= 500) return fallback;
  if (!body || typeof body !== 'object') return fallback;

  const details = body.errors && typeof body.errors === 'object'
    ? Object.values(body.errors).flat().filter(value => typeof value === 'string').join(' ')
    : '';
  if (details) return details;
  if (typeof body.message === 'string' && body.message) return body.message;
  if (typeof body.title === 'string' && body.title) return body.title;
  return fallback;
}
