// ─────────────────────────────────────────────────────────────
//  src/lib/api/defineRoute.ts
//  One wrapper for API route handlers. In a fixed order it runs:
//    session → guardRoute (origin, body size, rate limit keyed by user)
//    → sign-in check → params / query / body validation (Zod)
//    → plan gate (MongoDB, not the JWT) → handler → { success, … } JSON.
//  Handlers hold no HTTP plumbing: they get typed input and return data,
//  return a Response for anything special, or throw RouteError.
// ─────────────────────────────────────────────────────────────

import { NextResponse, type NextRequest } from 'next/server'
import type { z } from 'zod'
import { auth } from '@/auth'
import { getEffectivePlanForUserId, planGateJsonResponse, planMeetsGate, type PlanGate } from '@/lib/security/planAccess'
import { guardRoute } from '@/lib/security/presets'
import type { RouteSecurityOptions } from '@/lib/security/route'
import type { UserPlan } from '@/types/astrology'
import { RouteError } from '@/lib/api/errors'

export { RouteError }

type Schema = z.ZodType
type Out<S> = S extends z.ZodType ? z.output<S> : undefined
type ValidationError = string | ((error: z.ZodError) => string) | { message: string; details: true }

/** Fixed preset, or one that depends on whether the caller is signed in (readings, chart calculate). */
export type RouteSecurity = RouteSecurityOptions | ((userId: string | undefined) => RouteSecurityOptions)

export interface RouteSpec<B extends Schema | undefined, Q extends Schema | undefined, P extends Schema | undefined, A extends boolean> {
  /** Route path for error logs, e.g. 'clients/[id]' (logged as `[api/clients/[id]] PATCH`). */
  tag: string
  /** A routeSecurityPresets.*() value, or a function of the signed-in user id. */
  security: RouteSecurity
  /** Signed-in user required (401 otherwise). Default true. */
  auth?: A
  /** Public auth flows do not use a session and must share the same IP limit for all callers. */
  skipSession?: A extends false ? true : never
  /** Public GET whose quota protects upstream work only. Local answers do not consume it. */
  cachedPublicGet?: A extends false ? (req: NextRequest) => Promise<Response | null> : never
  unauthorizedError?: string
  /** Plan the signed-in user must have (403 with upgrade details otherwise). Needs auth. */
  plan?: A extends true ? PlanGate : never
  body?: B
  query?: Q
  /** Preserve a route's validation message, optionally alongside the issue details. */
  validationError?: ValidationError
  /** Distinguish unreadable JSON from valid JSON that does not match the schema. */
  invalidJsonError?: string
  /** Dynamic segments. A value that fails is answered with `paramsError` (default 404 Not found), so bad ids look like missing ones. */
  params?: P
  paramsError?: { status: number; error: string }
  /** Plain 500 body when the handler throws something other than RouteError (default Internal Server Error). */
  serverError?: string
}

export interface RouteContext<B, Q, P, A extends boolean> {
  req: NextRequest
  userId: A extends true ? string : string | undefined
  /** Role from the same server-side session as userId (never the request body). */
  role: string | undefined
  /** Effective plan from MongoDB when the route has a plan gate. */
  plan: UserPlan | undefined
  body: B
  query: Q
  params: P
}

type Result = Response | Record<string, unknown> | void
type NextContext = { params: Promise<Record<string, string | string[]>> }

const json = (status: number, payload: Record<string, unknown>) => NextResponse.json(payload, { status })

function invalid(error: z.ZodError, message?: ValidationError) {
  if (typeof message === 'object') return json(400, { success: false, error: message.message, details: error.issues })
  if (message) return json(400, { success: false, error: typeof message === 'string' ? message : message(error) })
  return json(400, { success: false, error: 'Invalid input', details: error.issues })
}

export function defineRoute<
  B extends Schema | undefined = undefined,
  Q extends Schema | undefined = undefined,
  P extends Schema | undefined = undefined,
  A extends boolean = true,
>(
  spec: RouteSpec<B, Q, P, A>,
  handler: (ctx: RouteContext<Out<B>, Out<Q>, Out<P>, A>) => Result | Promise<Result>,
) {
  const authRequired = spec.auth ?? true

  return async function route(req: NextRequest, next: NextContext): Promise<Response> {
    try {
      const session = spec.skipSession && !authRequired ? null : await auth()
      const userId = session?.user?.id

      const security = typeof spec.security === 'function' ? spec.security(userId) : spec.security
      if (spec.cachedPublicGet && spec.skipSession && !authRequired && req.method === 'GET') {
        // Even a cache hit must satisfy all non-quota security checks.
        const blocked = await guardRoute(req, { ...security, rateLimit: undefined })
        if (blocked) return blocked
        const local = await spec.cachedPublicGet(req)
        if (local) return local
      }
      const blocked = await guardRoute(req, security, { userId })
      if (blocked) return blocked

      if (authRequired && !userId) return json(401, { success: false, error: spec.unauthorizedError ?? 'Unauthorized' })

      let params: unknown
      if (spec.params) {
        const parsed = spec.params.safeParse(await next.params)
        if (!parsed.success) {
          const e = spec.paramsError ?? { status: 404, error: 'Not found' }
          return json(e.status, { success: false, error: e.error })
        }
        params = parsed.data
      }

      let query: unknown
      if (spec.query) {
        const parsed = spec.query.safeParse(Object.fromEntries(new URL(req.url).searchParams))
        if (!parsed.success) return invalid(parsed.error, spec.validationError)
        query = parsed.data
      }

      let body: unknown
      if (spec.body) {
        const raw = await req.json().catch(() => {
          if (spec.invalidJsonError) throw new RouteError(400, spec.invalidJsonError)
          return undefined
        })
        const parsed = spec.body.safeParse(raw)
        if (!parsed.success) return invalid(parsed.error, spec.validationError)
        body = parsed.data
      }

      let plan: UserPlan | undefined
      if (spec.plan && userId) {
        plan = (await getEffectivePlanForUserId(userId)) ?? undefined
        if (!plan || !planMeetsGate(plan, spec.plan)) return planGateJsonResponse(spec.plan)
      }

      const result = await handler({
        req,
        userId: userId as RouteContext<Out<B>, Out<Q>, Out<P>, A>['userId'],
        role: session?.user?.role,
        plan,
        body: body as Out<B>,
        query: query as Out<Q>,
        params: params as Out<P>,
      })
      if (result instanceof Response) return result
      return NextResponse.json(
        { success: true, ...result },
        userId ? { headers: { 'Cache-Control': 'private, no-store' } } : undefined,
      )
    } catch (err) {
      if (err instanceof RouteError) {
        return NextResponse.json(
          { success: false, error: err.message, ...err.extra },
          { status: err.status, headers: err.headers },
        )
      }
      console.error(`[api/${spec.tag}] ${req.method}`, err)
      return json(500, { success: false, error: spec.serverError ?? 'Internal Server Error' })
    }
  }
}
