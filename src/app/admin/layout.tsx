// ─────────────────────────────────────────────────────────────
//  src/app/admin/layout.tsx
//  Dedicated layout for administrative dashboard.
//  Includes authentication guard and admin sidebar.
// ─────────────────────────────────────────────────────────────

import type { Metadata } from 'next'
import React from 'react'

export const metadata: Metadata = {
  title:  'Admin — Vedaansh',
  robots: { index: false, follow: false },
}
import { requireAdmin } from '@/lib/services/adminAuth'
import { redirect } from 'next/navigation'
import { AdminShellClient } from '@/features/admin/AdminShellClient'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Role from MongoDB, like every admin API: the login token can lag a
  // role change by up to a minute. (The proxy's token check runs first.)
  const admin = await requireAdmin()
  if (!admin) redirect('/')

  return (
    <AdminShellClient user={{ name: admin.user.name ?? null, email: admin.user.email ?? null }}>
      {children}
    </AdminShellClient>
  )
}
