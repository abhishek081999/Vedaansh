import { z } from 'zod'
import { objectIdSchema } from '@/lib/security/validation'
import { defineAdminRoute } from '@/lib/api/defineAdminRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { deleteChart } from '@/lib/services/adminCharts'

const params = z.object({ id: objectIdSchema })

export const DELETE = defineAdminRoute(
  {
    tag: 'admin/charts/[id]',
    security: routeSecurityPresets.adminMutate(),
    params,
    paramsError: { status: 404, error: 'Chart not found' },
    serverError: 'Failed to delete chart',
  },
  ({ admin, params }) => deleteChart(admin, params.id),
)
