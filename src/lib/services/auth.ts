import { randomBytes } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { MongoClient, type Collection } from 'mongodb'
import { z } from 'zod'
import { RouteError } from '@/lib/api/errors'
import { User } from '@/lib/db/models/User'
import connectDB from '@/lib/db/mongodb'
import { sendPasswordResetEmail, sendVerificationEmail } from '@/lib/email'
import type { EngineLang } from '@/lib/engine/lang'
import { validatePassword } from '@/lib/security/passwordPolicy'
import { hashOneTimeToken } from '@/lib/security/tokens'
import { getEffectivePlan } from '@/lib/subscription/entitlements'

export const SignupSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(12, 'Password must be at least 12 characters'),
})
export const ForgotPasswordSchema = z.object({ email: z.string().email() })
export const ResetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(12, 'Password must be at least 12 characters'),
})
export const VerifyBodySchema = z.object({ token: z.string().min(1).max(512) })

async function withUsers<T>(work: (users: Collection) => Promise<T>) {
  const client = new MongoClient(process.env.MONGODB_URI!)
  try {
    await client.connect()
    return await work(client.db(process.env.MONGODB_DB_NAME || 'jyotish').collection('users'))
  } finally {
    await client.close()
  }
}

function checkPassword(password: string) {
  const error = validatePassword(password)
  if (error) throw new RouteError(400, error)
}

export async function signup(input: z.output<typeof SignupSchema>, lang: EngineLang) {
  checkPassword(input.password)
  const email = input.email.toLowerCase()
  const passwordHash = await bcrypt.hash(input.password, 12)
  const token = randomBytes(32).toString('hex')
  await withUsers(async users => {
    if (await users.findOne({ email })) throw new RouteError(409, 'User already exists')
    await users.insertOne({
      name: input.name, email, passwordHash, plan: 'free', emailVerified: null,
      verificationToken: hashOneTimeToken(token),
      verificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
      preferences: {}, devices: [], createdAt: new Date(), updatedAt: new Date(),
    })
  })
  const sent = await sendVerificationEmail(email, token, lang)
  if (!sent.success) console.error('[signup] failed to send email:', sent.error)
  return { message: 'Verification email sent. Please check your inbox.', verified: false }
}

export async function forgotPassword(input: z.output<typeof ForgotPasswordSchema>, lang: EngineLang) {
  const email = input.email.toLowerCase()
  const token = await withUsers(async users => {
    const user = await users.findOne({ email }, { projection: { passwordHash: 1, resetRequestedAt: 1 } })
    if (!user?.passwordHash) return
    const lastRequest = user.resetRequestedAt ? new Date(user.resetRequestedAt).getTime() : NaN
    if (Date.now() - lastRequest < 2 * 60 * 1000) return

    const token = randomBytes(32).toString('hex')
    await users.updateOne({ email }, { $set: {
      resetToken: hashOneTimeToken(token),
      resetTokenExpires: new Date(Date.now() + 60 * 60 * 1000),
      resetRequestedAt: new Date(),
    } })
    return token
  })
  if (token) await sendPasswordResetEmail(email, token, lang)
  // The same reply for an unknown account, an OAuth account, cooldown and a sent email.
  return { message: 'If that email exists, a reset link has been sent.' }
}

export async function resetPassword({ token, password }: z.output<typeof ResetPasswordSchema>) {
  checkPassword(password)
  const resetToken = hashOneTimeToken(token)
  const expired = () => new RouteError(400, 'Reset link is invalid or has expired.')
  await withUsers(async users => {
    const user = await users.findOne({ resetToken, resetTokenExpires: { $gt: new Date() } }, { projection: { _id: 1 } })
    if (!user) throw expired()
    const passwordHash = await bcrypt.hash(password, 12)
    // The token may have expired, been replaced or been consumed while hashing.
    const result = await users.updateOne({ _id: user._id, resetToken, resetTokenExpires: { $gt: new Date() } }, {
      $set: { passwordHash, updatedAt: new Date() },
      $unset: { resetToken: '', resetTokenExpires: '' },
    })
    if (!result.matchedCount) throw expired()
  })
  return { message: 'Password updated successfully.' }
}

export async function verifyEmail(token: string | null) {
  if (!token) throw new RouteError(400, 'Missing token')
  const result = await withUsers(users => users.updateOne(
    { verificationToken: hashOneTimeToken(token), verificationExpires: { $gt: new Date() } },
    { $set: { emailVerified: new Date() }, $unset: { verificationToken: '', verificationExpires: '' } },
  ))
  if (!result.matchedCount) throw new RouteError(400, 'Invalid or expired token')
}

export async function refreshPlan(userId: string) {
  await connectDB()
  const user = await User.findById(userId).select('plan planExpiresAt').lean<{
    plan?: string
    planExpiresAt?: Date | null
  }>()
  if (!user) throw new RouteError(404, 'User not found')
  return { plan: getEffectivePlan(user.plan, user.planExpiresAt), expiresAt: user.planExpiresAt }
}
