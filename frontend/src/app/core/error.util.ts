import { HttpErrorResponse } from '@angular/common/http';

import { ApiError } from './models';

/** Turns any HttpClient failure into one sentence we can show in a toast. */
export function extractErrorMessage(err: unknown): string {
  if (!(err instanceof HttpErrorResponse)) {
    return 'Something went wrong';
  }
  if (err.status === 0) {
    return 'Cannot reach server — is the backend running on :8080?';
  }

  const body = err.error as ApiError | null;
  if (!body?.message) {
    return `Request failed (HTTP ${err.status})`;
  }
  if (body.fieldErrors) {
    const fields = Object.values(body.fieldErrors).join('; ');
    if (fields) {
      return `${body.message}: ${fields}`;
    }
  }
  return body.message;
}
