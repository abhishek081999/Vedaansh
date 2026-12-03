// ─────────────────────────────────────────────────────────────
//  GET    /api/chart/notes?chartId=          — notes on a saved chart
//  POST   /api/chart/notes                   — add one (a dasha tag needs Platinum)
//  DELETE /api/chart/notes?chartId=&noteId=  — remove one
//  Logic: src/lib/services/charts.ts
// ─────────────────────────────────────────────────────────────
import { defineRoute } from '@/lib/api/defineRoute'
import { requirePlanGate } from '@/lib/security/planAccess'
import { routeSecurityPresets } from '@/lib/security/presets'
import {
  chartNoteDeleteQuerySchema,
  chartNoteGetQuerySchema,
  chartNotePostSchema,
} from '@/lib/security/validation'
import { addChartNote, deleteChartNote, listChartNotes } from '@/lib/services/charts'

export const runtime = 'nodejs'

export const GET = defineRoute(
  { tag: 'chart/notes', security: routeSecurityPresets.chartRead(), query: chartNoteGetQuerySchema },
  async ({ userId, query }) => ({ notes: await listChartNotes(userId, query.chartId) }),
)

export const POST = defineRoute(
  { tag: 'chart/notes', security: routeSecurityPresets.chartWrite(), body: chartNotePostSchema },
  async ({ userId, body: { chartId, ...note } }) => {
    // Plain notes are free; tagging a note to a dasha period is Platinum.
    if (note.dashaTag) {
      const gated = await requirePlanGate(userId, 'platinum')
      if (gated) return gated
    }
    return { notes: await addChartNote(userId, chartId, note) }
  },
)

export const DELETE = defineRoute(
  { tag: 'chart/notes', security: routeSecurityPresets.chartWrite(), query: chartNoteDeleteQuerySchema },
  async ({ userId, query }) => ({ notes: await deleteChartNote(userId, query.chartId, query.noteId) }),
)
