import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { listReadings, SaveReadingSchema, saveReading } from '@/lib/services/numerology'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export const GET = defineRoute(
  {
    tag: 'numerology/saved', security: routeSecurityPresets.chartRead(),
    unauthorizedError: 'Not authenticated', serverError: 'Failed to fetch saved readings',
  },
  ({ userId, req }) => listReadings(userId, req.nextUrl.searchParams),
)

export const POST = defineRoute(
  {
    tag: 'numerology/saved', security: routeSecurityPresets.chartWrite(), body: SaveReadingSchema,
    unauthorizedError: 'Sign in to save this reading', invalidJsonError: 'Invalid JSON body',
    serverError: 'Failed to save reading',
  },
  async ({ userId, body }) => ({ readingId: await saveReading(userId, body) }),
)
