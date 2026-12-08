import { HttpErrorResponse } from '@angular/common/http';

export function apiError(error: HttpErrorResponse, fallback: string): string {
  const errors = error.error?.errors as Record<string, string[]> | undefined;
  const details = errors ? Object.values(errors).flat().join(' ') : '';
  return details || error.error?.title || fallback;
}
