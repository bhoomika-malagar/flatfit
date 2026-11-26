/**
 * Tiny fetch wrapper for the FlatFit API.
 * The server always answers { success, data } or { success: false, error },
 * so this unwraps `data` on success and throws a typed error otherwise.
 */
export class ApiRequestError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

type Envelope<T> =
  { success: true; data: T } | { success: false; error: { code: string; message: string } };

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    credentials: 'include', // send cookies (refresh token) with every request
    headers: { 'Content-Type': 'application/json', ...init?.headers },
    ...init,
  });

  const body = (await res.json().catch(() => null)) as Envelope<T> | null;

  if (!body) throw new ApiRequestError(res.status, 'NETWORK', 'The server did not respond');
  if (!body.success) throw new ApiRequestError(res.status, body.error.code, body.error.message);
  return body.data;
}
