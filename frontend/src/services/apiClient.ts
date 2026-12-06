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

function getApiBaseUrl(): string {
  const configuredUrl = import.meta.env.VITE_API_URL?.trim();
  const baseUrl = configuredUrl || (import.meta.env.DEV ? 'http://localhost:5000' : '');
  if (!baseUrl) {
    throw new Error('The AURA API is not configured. Set VITE_API_URL to the deployed backend URL and redeploy the frontend.');
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(baseUrl);
  } catch {
    throw new Error('VITE_API_URL must be an absolute backend URL.');
  }

  if (import.meta.env.PROD) {
    if (['localhost', '127.0.0.1', '[::1]'].includes(parsedUrl.hostname)) {
      throw new Error('The deployed AURA frontend cannot use localhost as its API. Set VITE_API_URL to the deployed backend URL and redeploy.');
    }
    if (parsedUrl.protocol !== 'https:') {
      throw new Error('The deployed AURA API URL must use HTTPS.');
    }
  }

  const normalizedUrl = baseUrl.replace(/\/+$/, '');
  return normalizedUrl.endsWith('/api') ? normalizedUrl : `${normalizedUrl}/api`;
}

export async function apiRequest<T>(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const accessToken = isPrototypeMode ? 'local-prototype' : await getAccessToken();
  const response = await fetch(`${getApiBaseUrl()}${endpoint}`, {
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
