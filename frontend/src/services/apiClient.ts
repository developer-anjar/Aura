import { getAccessToken } from '@/services/supabaseClient';
import { isPrototypeMode } from '@/services/prototypeMode';

/**
 * Authenticated client for the AURA API. Only the public Supabase anon key
 * belongs in the browser; backend service credentials stay server-side.
 */
export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
}

const configuredUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const normalizedUrl = configuredUrl.replace(/\/+$/, '');
const API_BASE_URL = normalizedUrl.endsWith('/api') ? normalizedUrl : `${normalizedUrl}/api`;

export async function apiRequest<T>(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const accessToken = isPrototypeMode ? 'local-prototype' : await getAccessToken();
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: options.method ?? 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: options.signal,
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null) as
      | { error?: { message?: string } }
      | null;
    throw new Error(body?.error?.message ?? `API request failed (${response.status}).`);
  }

  return (await response.json()) as T;
}
