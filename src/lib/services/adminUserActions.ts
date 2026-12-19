// ─────────────────────────────────────────────────────────────
//  src/lib/services/adminUserActions.ts
//  One-off admin actions on a user account (POST /api/admin/users/[id]/actions):
//  suspend / unsuspend, clear devices, resend verification, send a
//  password reset, delete. Each is written to the audit log.
// ─────────────────────────────────────────────────────────────

import { randomBytes } from 'node:crypto'
import { z } from 'zod'
import connectDB from '@/lib/db/mongodb'
import { User } from '@/lib/db/models/User'
import { RouteError } from '@/lib/api/errors'
import { canRestrictUser } from '@/lib/admin/guards'
import { logAdminAction } from '@/lib/services/adminAudit'
import type { AdminSessionUser } from '@/lib/services/adminAuth'
import { deleteUserAccount } from '@/lib/services/accountLifecycle'
import { sendPasswordResetEmail, sendVerificationEmail } from '@/lib/email'
import { hashOneTimeToken } from '@/lib/security/tokens'
import { engineLangFromUser } from '@/lib/requestLang'
import type { AppRole } from '@/lib/security/roles'

export const AdminUserActionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('suspend'), reason: z.string().trim().min(1, 'Give a reason').max(300) }),
  z.object({ action: z.literal('unsuspend') }),
  z.object({ action: z.literal('clearDevices') }),
  z.object({ action: z.literal('resendVerification') }),
  z.object({ action: z.literal('sendPasswordReset') }),
  /** The admin types the user's email to confirm. */
  z.object({ action: z.literal('delete'), confirmEmail: z.string().trim().min(1) }),
])
export type AdminUserAction = z.output<typeof AdminUserActionSchema>

type Target = {
  _id: unknown
  email: string
  role: AppRole
  emailVerified?: Date | null
  passwordHash?: string | null
  suspendedAt?: Date | null
  devices?: unknown[]
  preferences?: { language?: string }
}

function restrict(admin: AdminSessionUser, id: string, user: Target) {
  const guard = canRestrictUser({ actorId: admin.id, targetId: id, targetRole: user.role })
  if (!guard.ok) throw new RouteError(400, guard.error)
}

export async function runAdminUserAction(admin: AdminSessionUser, id: string, body: AdminUserAction) {
  await connectDB()
  const user = await User.findById(id)
    .select('+passwordHash email role emailVerified suspendedAt devices preferences.language')
    .lean() as Target | null
  if (!user) throw new RouteError(404, 'User not found')

  const audit = (metadata: Record<string, unknown> = {}) => logAdminAction({
    adminId: admin.id,
    adminEmail: admin.email,
    action: `user.${body.action}`,
    targetType: 'user',
    targetId: id,
    metadata: { email: user.email, ...metadata },
  })
  const lang = engineLangFromUser(user.preferences?.language)

  switch (body.action) {
    case 'suspend': {
      restrict(admin, id, user)
      if (user.suspendedAt) throw new RouteError(400, 'This account is already suspended')
      await User.updateOne({ _id: id }, { $set: { suspendedAt: new Date(), suspendedReason: body.reason } })
      await audit({ reason: body.reason })
      return { message: 'Account suspended. Open sessions end within a minute.' }
    }

    case 'unsuspend': {
      if (!user.suspendedAt) throw new RouteError(400, 'This account is not suspended')
      await User.updateOne({ _id: id }, { $unset: { suspendedAt: '', suspendedReason: '' } })
      await audit()
      return { message: 'Suspension lifted. The user can sign in again.' }
    }

    case 'clearDevices': {
      const count = user.devices?.length ?? 0
      await User.updateOne({ _id: id }, { $set: { devices: [] } })
      await audit({ cleared: count })
      return { message: count ? `Cleared ${count} device${count === 1 ? '' : 's'}.` : 'No devices to clear.' }
    }

    case 'resendVerification': {
      if (user.emailVerified) throw new RouteError(400, 'This email is already verified')
      const token = randomBytes(32).toString('hex')
      await User.updateOne({ _id: id }, { $set: {
        verificationToken: hashOneTimeToken(token),
        verificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
      } })
      const sent = await sendVerificationEmail(user.email, token, lang)
      await audit({ sent: sent.success })
      if (!sent.success) throw new RouteError(502, 'The verification email could not be sent')
      return { message: `Verification email sent to ${user.email}.` }
    }

    case 'sendPasswordReset': {
      if (!user.passwordHash) throw new RouteError(400, 'This user signs in with Google and has no password')
      const token = randomBytes(32).toString('hex')
      await User.updateOne({ _id: id }, { $set: {
        resetToken: hashOneTimeToken(token),
        resetTokenExpires: new Date(Date.now() + 60 * 60 * 1000),
        resetRequestedAt: new Date(),
      } })
      const sent = await sendPasswordResetEmail(user.email, token, lang)
      await audit({ sent: sent.success })
      if (!sent.success) throw new RouteError(502, 'The password reset email could not be sent')
      return { message: `Password reset link sent to ${user.email}. It works for one hour.` }
    }

    case 'delete': {
      restrict(admin, id, user)
      if (body.confirmEmail.toLowerCase() !== user.email.toLowerCase()) {
        throw new RouteError(400, 'The email you typed does not match this account')
      }
      // Logged first: once deleted there is nothing left to point at.
      await audit()
      await deleteUserAccount(id)
      return { message: `Deleted ${user.email} and all their data.`, deleted: true }
    }
  }
}
