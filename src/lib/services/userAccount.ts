import { z } from 'zod'
import { RouteError } from '@/lib/api/errors'
import {
  deleteUserAccount,
  verifyAccountDeletionPassword,
} from '@/lib/services/accountLifecycle'
import { buildUserDataExport } from '@/lib/services/accountLifecycle'

export const DeleteAccountSchema = z.object({
  confirmPhrase: z.literal('DELETE'),
  password: z.string().optional(),
})

export async function deleteOwnAccount(userId: string, role: string | undefined, password: string | undefined) {
  if (role === 'admin') {
    throw new RouteError(403, 'Admin accounts cannot be self-deleted. Contact another administrator.')
  }
  const verified = await verifyAccountDeletionPassword(userId, password)
  if (!verified.ok) throw new RouteError(400, verified.error)
  await deleteUserAccount(userId)
}

export async function exportOwnAccount(userId: string) {
  const payload = await buildUserDataExport(userId)
  if (!payload) {
    throw new RouteError(404, 'User not found')
  }

  const filename = `vedaansh-export-${userId.slice(-8)}-${Date.now()}.json`

  return new Response(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  })
}
