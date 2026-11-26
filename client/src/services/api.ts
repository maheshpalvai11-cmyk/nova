import { supabase } from '../config/supabase';

const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
const isLocalApiInProduction = import.meta.env.PROD
  && /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(?:\/|$)/i.test(configuredApiBaseUrl ?? '');
const apiBaseUrl = !configuredApiBaseUrl || isLocalApiInProduction
  ? '/api'
  : configuredApiBaseUrl;

export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  if (!supabase) {
    throw new ApiError('Connect Supabase by setting the client environment variables.', 503);
  }

  let session = null;
  try {
    const sessionRes = await supabase.auth.getSession();
    session = sessionRes.data?.session ?? null;
  } catch (err) {
    console.warn('[API] Could not retrieve session from Supabase:', err);
  }

  if (!session?.access_token) {
    throw new ApiError('Please sign in to continue.', 401);
  }

  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
      ...options.headers,
    },
  });
  const body: { success?: boolean; data?: T; error?: { message?: string } } = await response
    .json()
    .catch(() => ({}));

  if (!response.ok || !body.success) {
    if (response.status === 401) {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) console.error('Unable to clear the expired local session:', error.message);
    }
    throw new ApiError(body.error?.message ?? 'The request could not be completed.', response.status);
  }
  return body.data as T;
}

export function jsonBody(value: unknown): string {
  return JSON.stringify(value);
}
