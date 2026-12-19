import { NextRequest } from 'next/server'
import { expect, it, vi } from 'vitest'

const { audit, deliver } = vi.hoisted(() => ({ audit: vi.fn(), deliver: vi.fn() }))
vi.mock('@/auth', () => ({ auth: async () => ({ user: { id: 'a1' } }) }))
vi.mock('@/lib/services/adminAuth', () => ({
  requireAdmin: async () => ({ user: { id: 'a1', email: 'admin@example.com', role: 'admin' } }),
}))
vi.mock('@/lib/security/planAccess', () => ({}))
vi.mock('@/lib/security/presets', () => ({
  routeSecurityPresets: { adminBroadcast: () => ({}), adminRead: () => ({}) }, guardRoute: async () => null,
}))
vi.mock('@/lib/services/adminAudit', () => ({ logAdminAction: audit }))
vi.mock('@/lib/services/adminBroadcast', () => ({ getBroadcastRecipients: async () => [{ id: 'u1', email: 'user@example.com' }] }))
vi.mock('@/lib/email', () => ({ isEmailConfigured: () => true, sendAdminBroadcastEmails: deliver }))
vi.mock('@/lib/redis', () => ({ redis: {}, CACHE_CLEANUP_PREFIXES: {} }))
vi.mock('@/lib/db/mongodb', () => ({ default: vi.fn() }))
vi.mock('@/lib/db/models/AdminAuditLog', () => ({ AdminAuditLog: {} }))

import { POST } from '@/app/api/admin/broadcast/route'

it('audits a failed broadcast and returns the delivery counts with 502', async () => {
  deliver.mockResolvedValue({ sent: 0, failed: 1, errors: ['Provider unavailable'] })
  const req = new NextRequest('https://example.com/api/admin/broadcast', {
    method: 'POST', body: JSON.stringify({ subject: 'Notice', message: 'Test' }),
  })
  const response = await POST(req, { params: Promise.resolve({}) })
  expect(audit).toHaveBeenCalledWith(expect.objectContaining({
    adminId: 'a1', action: 'broadcast.create', targetId: 'all',
    metadata: expect.objectContaining({ recipientCount: 1, emailsSent: 0, emailsFailed: 1 }),
  }))
  expect(response.status).toBe(502)
  expect(await response.json()).toEqual({
    success: false, error: 'Provider unavailable', recipientCount: 1, emailsSent: 0, emailsFailed: 1,
  })
})
