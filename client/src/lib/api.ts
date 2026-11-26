import { useAuthStore, type User } from '@/store/auth';

/**
 * Fetch wrapper for the FlatFit API.
 *  - unwraps the { success, data } envelope
 *  - attaches the access token
 *  - when the token has expired, refreshes it once and retries the request
 */
export class ApiRequestError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: Record<string, string[]>,
  ) {
    super(message);
  }
}

type Envelope<T> =
  | { success: true; data: T }
  | {
      success: false;
      error: { code: string; message: string; details?: Record<string, string[]> };
    };

type Options = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  /** Set false for login/register, which don't need a token */
  auth?: boolean;
};

export async function api<T>(path: string, options: Options = {}, isRetry = false): Promise<T> {
  const { method = 'GET', body, auth = true } = options;
  const token = useAuthStore.getState().accessToken;

  const res = await fetch(`/api${path}`, {
    method,
    credentials: 'include', // sends the refresh cookie to /api/auth/*
    headers: {
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
      ...(auth && token && { Authorization: `Bearer ${token}` }),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return undefined as T;

  const json = (await res.json().catch(() => null)) as Envelope<T> | null;
  if (!json)
    throw new ApiRequestError(res.status, 'NETWORK', 'The server did not respond. Try again.');

  if (!json.success) {
    // Access token expired → get a new one and retry this request once
    if (json.error.code === 'TOKEN_EXPIRED' && !isRetry && (await refreshSession())) {
      return api<T>(path, options, true);
    }
    throw new ApiRequestError(res.status, json.error.code, json.error.message, json.error.details);
  }
  return json.data;
}

export type SessionResponse = { user: User; accessToken: string };

let inFlight: Promise<boolean> | null = null;

/**
 * Exchanges the refresh cookie for a new access token.
 * If several requests (or React StrictMode) ask at once, they share ONE request.
 * Without this, two parallel refreshes would send the same token twice, and the
 * server's reuse detection would log the user out.
 */
export function refreshSession(): Promise<boolean> {
  inFlight ??= (async () => {
    try {
      const { user, accessToken } = await api<SessionResponse>(
        '/auth/refresh',
        { method: 'POST', auth: false },
        true,
      );
      useAuthStore.getState().setSession(user, accessToken);
      return true;
    } catch {
      useAuthStore.getState().clearSession();
      return false;
    } finally {
      inFlight = null;
    }
  })();
  return inFlight;
}
