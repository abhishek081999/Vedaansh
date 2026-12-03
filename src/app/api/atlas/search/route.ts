import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { cachedAtlasResult, searchAtlas } from '@/lib/services/atlas'

export const GET = defineRoute(
  {
    tag: 'atlas/search', security: routeSecurityPresets.atlasSearch(),
    auth: false, skipSession: true,
    cachedPublicGet: req => cachedAtlasResult(req.nextUrl.searchParams),
  },
  ({ req }) => searchAtlas(req.nextUrl.searchParams),
)
