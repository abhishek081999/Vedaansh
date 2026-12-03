// ─────────────────────────────────────────────────────────────
//  GET    /api/milan/:id  — one saved match owned by the user
//  DELETE /api/milan/:id  — remove that match
//  Logic: src/lib/services/milan.ts
// ─────────────────────────────────────────────────────────────
import { z } from 'zod'
import { defineRoute, RouteError } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { objectIdSchema } from '@/lib/security/validation'
import { deleteMilan, getMilan } from '@/lib/services/milan'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const params = z.object({ id: objectIdSchema })
const paramsError = { status: 400, error: 'Invalid id' }

export const GET = defineRoute(
  { tag: 'milan/[id]', security: routeSecurityPresets.chartRead(), params, paramsError },
  async ({ userId, params }) => {
    const milan = await getMilan(userId, params.id)
    if (!milan) throw new RouteError(404, 'Kundali Milan not found')
    return { milan }
  },
)

export const DELETE = defineRoute(
  { tag: 'milan/[id]', security: routeSecurityPresets.chartWrite(), params, paramsError },
  async ({ userId, params }) => {
    if (!(await deleteMilan(userId, params.id))) throw new RouteError(404, 'Kundali Milan not found')
  },
)
