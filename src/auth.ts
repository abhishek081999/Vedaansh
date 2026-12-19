// ─────────────────────────────────────────────────────────────
//  src/auth.ts
//  NextAuth.js v5 — Google OAuth + email/password credentials
//  MongoDB adapter stores sessions/users in Atlas
// ─────────────────────────────────────────────────────────────

import NextAuth from 'next-auth'
import Google      from 'next-auth/providers/google'
import Credentials from 'next-auth/providers/credentials'
import { CredentialsSignin } from 'next-auth'
import { MongoDBAdapter } from '@auth/mongodb-adapter'
import { MongoClient } from 'mongodb'
import { getMongoClientPromise } from '@/lib/db/rawMongo'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import {
  clearFailedLogin,
  isLoginLocked,
  recordFailedLogin,
} from '@/lib/security/loginThrottle'
import { logSecurityEvent } from '@/lib/security/events'
import { getClientIp } from '@/lib/security/rateLimit'
import { getEffectivePlanForUserId } from '@/lib/security/planAccess'
import { syncSessionToken, type AppRole } from '@/lib/security/sessionToken'
import { getRoleForUserId, isUserSuspended } from '@/lib/services/userPlan'
import type { UserPlan } from '@/types/astrology'

// NextAuth adapter needs a raw MongoClient: Mongoose's own, so there is one pool
const clientPromise = getMongoClientPromise()

// ── Credentials validator ─────────────────────────────────────

/** Correct password, unverified email. The code reaches the client as `result.code`. */
class EmailNotVerified extends CredentialsSignin {
  code = 'email_not_verified'
}

/** Correct password, account suspended by an admin. */
class AccountSuspended extends CredentialsSignin {
  code = 'account_suspended'
}

const CredentialsSchema = z.object({
  email:    z.string().email(),
  password: z.string().min(8),
})

async function verifyCredentials(
  credentials: Partial<Record<string, unknown>>,
  request: Request,
) {
  const parsed = CredentialsSchema.safeParse(credentials)
  if (!parsed.success) return null

  const { email, password } = parsed.data
  const ip = getClientIp(request)

  if (await isLoginLocked(email, ip)) {
    logSecurityEvent('login_account_locked', { emailDomain: email.split('@')[1] ?? 'unknown', ip })
    return null
  }

  let unverified = false
  let suspended = false
  try {
    // Use raw MongoClient to look up user
    const client = await clientPromise
    const db     = client.db(process.env.MONGODB_DB_NAME || 'jyotish')
    const user   = await db.collection('users').findOne(
      { email: email.toLowerCase() },
      { projection: { _id: 1, email: 1, name: 1, image: 1, role: 1, plan: 1, passwordHash: 1, emailVerified: 1, suspendedAt: 1 } },
    )

    if (!user || !user.passwordHash) return null

    const valid = await bcrypt.compare(password, user.passwordHash)
    if (!valid) {
      logSecurityEvent('login_failed', { emailDomain: email.split('@')[1] ?? 'unknown', ip })
      await recordFailedLogin(email, ip)
      return null
    }

    await clearFailedLogin(email, ip)

    // Checked after the password, so the hint never reveals which emails have accounts.
    // Flagged here and thrown outside the try, which would otherwise swallow it.
    if (user.suspendedAt) suspended = true
    else if (!user.emailVerified) unverified = true
    else return {
      id:    user._id.toString(),
      email: user.email,
      name:  user.name,
      image: user.image ?? null,
      role:  user.role ?? 'user',
      plan:  user.plan ?? 'free',
    }
  } catch (err) {
    console.error('[auth] verifyCredentials error:', err)
    return null
  }
  if (suspended) throw new AccountSuspended()
  if (unverified) throw new EmailNotVerified()
  return null
}


// ── NextAuth configuration ────────────────────────────────────

const isProduction = process.env.NODE_ENV === 'production'

const baseAdapter = MongoDBAdapter(clientPromise, {
  databaseName: process.env.MONGODB_DB_NAME || 'jyotish',
})

/**
 * The adapter writes users straight to MongoDB, so Mongoose timestamps never run.
 * Add them here, in the same insert, so OAuth users sort and count by signup date.
 */
const adapter: typeof baseAdapter = {
  ...baseAdapter,
  createUser: (data) => {
    const now = new Date()
    return baseAdapter.createUser!({ ...data, createdAt: now, updatedAt: now } as typeof data)
  },
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter,

  // AUTH_URL may point at production while running `next dev` on localhost.
  // Auth.js then infers HTTPS and emits Secure cookies that http://localhost cannot store.
  useSecureCookies: isProduction,

  providers: [
    Google({
      clientId:     process.env.AUTH_GOOGLE_ID!,
      clientSecret: process.env.AUTH_GOOGLE_SECRET!,
      // Same email signed up with password then Google → link instead of OAuthAccountNotLinked.
      // Safe for Google: emails are provider-verified.
      allowDangerousEmailAccountLinking: true,
      authorization: {
        params: {
          prompt: 'consent',
          access_type: 'offline',
          response_type: 'code',
        },
      },
    }),

    Credentials({
      name: 'Email & Password',
      credentials: {
        email:    { label: 'Email',    type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      authorize: verifyCredentials,
    }),
  ],

  session: {
    strategy: 'jwt',   // JWT sessions work better with Credentials provider
    maxAge:   30 * 24 * 60 * 60,  // 30 days
  },

  cookies: {
    sessionToken: {
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: isProduction,
      },
    },
  },

  callbacks: {
    // Role and plan come only from sign-in and MongoDB. The `session` argument
    // (client data from update()) is deliberately ignored: see sessionToken.ts.
    async jwt({ token, user, trigger }) {
      const synced = await syncSessionToken(token, { user, trigger }, {
        getPlan: getEffectivePlanForUserId,
        getRole: getRoleForUserId,
        isSuspended: isUserSuspended,
      })
      // Suspended by an admin: returning null ends the session.
      return synced.suspended ? null : synced
    },

    // Google sign-in for a suspended account. Credentials sign-in is stopped in verifyCredentials.
    async signIn({ user, account }) {
      if (account?.provider !== 'google' || !user.email) return true
      try {
        const db = (await clientPromise).db(process.env.MONGODB_DB_NAME || 'jyotish')
        const existing = await db.collection('users').findOne(
          { email: user.email.toLowerCase() },
          { projection: { suspendedAt: 1 } },
        )
        return existing?.suspendedAt ? '/login?error=AccountSuspended' : true
      } catch (err) {
        console.error('[auth] signIn suspension check error:', err)
        return true
      }
    },

    async session({ session, token }) {
      // Expose plan and id in the client-facing session
      if (session.user) {
        session.user.role = token.role ?? 'user'
        session.user.plan = token.plan ?? 'free'
        session.user.id   = token.id ?? token.sub ?? ''
      }
      return session
    },
  },

  pages: {
    signIn:  '/login',
    error:   '/login',
  },

  events: {
    async createUser({ user }) {
      // After OAuth sign-up the adapter has already inserted the user, so
      // `$setOnInsert` would never run. Fill in app defaults only where a
      // field is still missing (pipeline update), never overwriting.
      try {
        const client = await clientPromise
        const db     = client.db(process.env.MONGODB_DB_NAME || 'jyotish')
        await db.collection('users').updateOne(
          { email: user.email },
          [{
            $set: {
              emailVerified: new Date(),
              plan:        { $ifNull: ['$plan', 'free'] },
              preferences: { $ifNull: ['$preferences', { $literal: {} }] },
              devices:     { $ifNull: ['$devices', { $literal: [] }] },
            },
          }],
        )
      } catch (err) {
        console.error('[auth] createUser event error:', err)
      }
    },
  },

  trustHost: true,
})

// ── Type augmentation ─────────────────────────────────────────
// Adds id / role / plan to the user, session and JWT so callers never cast.

declare module 'next-auth' {
  interface User {
    role?: AppRole
    plan?: UserPlan
  }
  interface Session {
    user: {
      id:    string
      email: string
      name:  string
      image: string | null
      role:  AppRole
      plan:  UserPlan
    }
  }
}

declare module '@auth/core/jwt' {
  interface JWT {
    role?: AppRole
    plan?: UserPlan
    id?:   string
    planSyncedAt?: number
    suspended?: boolean
  }
}
