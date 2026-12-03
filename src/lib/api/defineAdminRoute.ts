// ─────────────────────────────────────────────────────────────
//  src/lib/api/defineAdminRoute.ts
//  defineRoute + MongoDB role=admin check. Handlers get `admin`
//  (id/email/name). Signed-out → 401; signed-in non-admin → 403.
// ─────────────────────────────────────────────────────────────

import type { z } from 'zod'
import { requireAdmin, type AdminSessionUser } from '@/lib/services/adminAuth'
import {
  defineRoute,
  RouteError,
  type RouteContext,
  type RouteSpec,
} from '@/lib/api/defineRoute'

type Schema = z.ZodType
type Out<S> = S extends z.ZodType ? z.output<S> : undefined
type Result = Response | Record<string, unknown> | void

export type AdminRouteContext<B, Q, P> = RouteContext<B, Q, P, true> & {
  admin: AdminSessionUser
}

/** Same as defineRoute, but the handler only runs for users with role=admin. */
export function defineAdminRoute<
  B extends Schema | undefined = undefined,
  Q extends Schema | undefined = undefined,
  P extends Schema | undefined = undefined,
>(
  spec: Omit<RouteSpec<B, Q, P, true>, 'auth' | 'plan'>,
  handler: (ctx: AdminRouteContext<Out<B>, Out<Q>, Out<P>>) => Result | Promise<Result>,
) {
  return defineRoute(
    { ...spec, auth: true },
    async (ctx) => {
      const admin = await requireAdmin()
      if (!admin) throw new RouteError(403, 'Unauthorized. Admin access required.')
      return handler({ ...ctx, admin: admin.user })
    },
  )
}

export { RouteError }
