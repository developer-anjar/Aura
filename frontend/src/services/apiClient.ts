/**
 * AURA's hackathon build is frontend-only. This API adapter intentionally
 * fails closed so no stale or future component can contact a backend by
 * accident. Workspace changes are handled by localStore.ts.
 */
export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
}

export async function apiRequest<T>(
  endpoint: string,
  _options: ApiRequestOptions = {},
): Promise<T> {
  throw new Error(
    `Backend disconnected: ${endpoint} is unavailable in AURA local demo mode. Use the local mock-data service instead.`,
  );
}
