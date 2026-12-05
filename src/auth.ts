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
import type { UserPlan } from '@/types/astrology'

// NextAuth adapter needs a raw MongoClient: Mongoose's own, so there is one pool
const clientPromise = getMongoClientPromise()

// ── Credentials validator ─────────────────────────────────────

/** Correct password, unverified email. The code reaches the client as `result.code`. */
class EmailNotVerified extends CredentialsSignin {
  code = 'email_not_verified'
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
    logSecurityEvent('login_account_locked', { emailDomain: email.split('@')[1] ?? 'unknown' })
    return null
  }

  let unverified = false
  try {
    // Use raw MongoClient to look up user
    const client = await clientPromise
    const db     = client.db(process.env.MONGODB_DB_NAME || 'jyotish')
    const user   = await db.collection('users').findOne(
      { email: email.toLowerCase() },
      { projection: { _id: 1, email: 1, name: 1, image: 1, role: 1, plan: 1, passwordHash: 1, emailVerified: 1 } },
    )

    if (!user || !user.passwordHash) return null

    const valid = await bcrypt.compare(password, user.passwordHash)
    if (!valid) {
      await recordFailedLogin(email, ip)
      return null
    }

    await clearFailedLogin(email, ip)

    // Checked after the password, so the hint never reveals which emails have accounts.
    // Flagged here and thrown outside the try, which would otherwise swallow it.
    if (!user.emailVerified) unverified = true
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
  if (unverified) throw new EmailNotVerified()
  return null
}


// ── NextAuth configuration ────────────────────────────────────

const isProduction = process.env.NODE_ENV === 'production'

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: MongoDBAdapter(clientPromise, {
    databaseName: process.env.MONGODB_DB_NAME || 'jyotish',
  }),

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
    async jwt({ token, user, trigger, session }) {
      // On sign-in, embed plan into token
      if (user) {
        token.role  = user.role ?? 'user'
        token.plan  = user.plan ?? 'free'
        token.id    = user.id
      }

      // On session update (e.g., after plan upgrade)
      if (trigger === 'update') {
        if (session?.plan) token.plan = session.plan
        if (session?.role) token.role = session.role
      }

      // Keep JWT plan aligned with MongoDB (admin upgrades, webhooks, expiry)
      const userId = token.id ?? token.sub
      if (userId) {
        const lastSync = typeof token.planSyncedAt === 'number' ? token.planSyncedAt : 0
        const shouldSync = trigger === 'update' || Date.now() - lastSync > 60_000
        if (shouldSync) {
          try {
            const effectivePlan = await getEffectivePlanForUserId(userId)
            if (effectivePlan) {
              token.plan = effectivePlan
              token.planSyncedAt = Date.now()
            }
          } catch (err) {
            console.error('[auth] plan sync error:', err)
          }
        }
      }

      return token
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

type AppRole = 'user' | 'admin'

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
  }
}
