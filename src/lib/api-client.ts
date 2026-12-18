import type { ApiErrorResponse } from '@/types/action-response';

export class ApiClientError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly errors?: Record<string, string[]>;

  constructor(
    message: string,
    status: number,
    code?: string,
    errors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

export async function postApi<T>(
  url: string,
  body: FormData | Record<string, unknown>,
): Promise<T> {
  const isFormData =
    typeof FormData !== 'undefined' && body instanceof FormData;

  const response = await fetch(url, {
    method: 'POST',
    headers: isFormData ? undefined : { 'Content-Type': 'application/json' },
    body: isFormData ? body : JSON.stringify(body),
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const errorBody = payload as Partial<ApiErrorResponse> | null;
    throw new ApiClientError(
      errorBody?.message || `Request failed with status ${response.status}`,
      response.status,
      errorBody?.code,
      errorBody?.errors,
    );
  }

  return payload as T;
}
