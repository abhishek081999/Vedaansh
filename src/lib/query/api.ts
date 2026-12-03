// ─────────────────────────────────────────────────────────────
//  src/lib/query/api.ts
//  Browser fetch for the app's own { success, error } JSON APIs.
//  Returns the parsed body on success; throws ApiError (with the
//  server's message and HTTP status) otherwise. Used by query hooks.
// ─────────────────────────────────────────────────────────────

export class ApiError extends Error {
  constructor(readonly status: number, message: string, readonly body: Record<string, unknown> | null = null) {
    super(message)
  }
}

type Json = Record<string, unknown>

/** `json` is sent as a JSON body; a ready `body` is sent as given. */
export async function apiFetch<T = Json>(url: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, ...rest } = init
  if (json !== undefined) {
    const headers = new Headers(rest.headers)
    headers.set('Content-Type', 'application/json')
    Object.assign(rest, { headers, body: JSON.stringify(json) })
  }
  const res = await fetch(url, rest)
  const body = (await res.json().catch(() => null)) as Json | null
  if (!res.ok || !body || body.success === false) {
    throw new ApiError(res.status, typeof body?.error === 'string' ? body.error : `Request failed (${res.status})`, body)
  }
  return body as T
}

/** Retry network and 5xx failures once; never 4xx (validation, auth, plan gates, rate limits). */
export function retryServerErrors(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status < 500) return false
  return failureCount < 1
}

/**
 * For PDF / ICS / XLSX downloads: one shared fetch that still returns the raw
 * Response so callers can read `.blob()` / `.text()`. Throws ApiError on failure
 * when the body is JSON; otherwise throws with status text.
 */
export async function apiFetchResponse(
  url: string,
  init: RequestInit & { json?: unknown } = {},
): Promise<Response> {
  const { json, ...rest } = init
  if (json !== undefined) {
    const headers = new Headers(rest.headers)
    headers.set('Content-Type', 'application/json')
    Object.assign(rest, { headers, body: JSON.stringify(json) })
  }
  const res = await fetch(url, rest)
  if (res.ok) return res
  const body = (await res.json().catch(() => null)) as Json | null
  throw new ApiError(
    res.status,
    typeof body?.error === 'string' ? body.error : `Request failed (${res.status})`,
    body,
  )
}

/** The server's own error text when it sent one, otherwise the caller's fallback (for query `error`s). */
export function apiErrorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError && error.body?.error ? error.message : fallback
}
