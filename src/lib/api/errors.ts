// Errors a route handler or service throws to answer with a status instead of a 500.
// No framework imports, so services can throw it.

/** Answer with this status, message and extra JSON fields instead of a 500. */
export class RouteError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly extra: Record<string, unknown> = {},
    /** Optional response headers (e.g. Retry-After on a 503). */
    readonly headers?: HeadersInit,
  ) {
    super(message)
  }
}
