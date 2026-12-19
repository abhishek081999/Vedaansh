import { describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({
  run: vi.fn(),
  log: vi.fn(async () => undefined),
  recorded: [] as string[],
}))
vi.mock('@/lib/services/planExpiry', () => ({ runPlanExpiryReminders: m.run }))
vi.mock('@/lib/services/adminAudit', () => ({ logAdminAction: m.log }))
vi.mock('@/lib/services/cronRuns', () => ({
  recordCronRun: async (job: string, work: () => Promise<unknown>) => { m.recorded.push(job); return work() },
}))

import { runPlanExpiryNow } from '@/lib/services/adminJobs'

const admin = { id: '64b7f0c2a1b2c3d4e5f60718', email: 'admin@x.test', name: 'A', role: 'admin' as const }

describe('runPlanExpiryNow', () => {
  it('runs the job through the run record and logs who ran it', async () => {
    m.run.mockResolvedValueOnce({ checked: 5, sent: 2, skipped: 3, failed: 0, emailConfigured: true })
    const r = await runPlanExpiryNow(admin)
    expect(m.recorded).toEqual(['plan-expiry'])
    expect(r.message).toBe('Checked 5 plans: 2 sent, 3 already sent or not due.')
    expect(m.log).toHaveBeenCalledWith(expect.objectContaining({ action: 'job.run', targetId: 'plan-expiry', adminId: admin.id }))
  })

  it('says why nothing went out', async () => {
    m.run.mockResolvedValueOnce({ checked: 0, sent: 0, skipped: 0, failed: 0, emailConfigured: false })
    expect((await runPlanExpiryNow(admin)).message).toMatch(/not set up/)
    m.run.mockResolvedValueOnce({ checked: 0, sent: 0, skipped: 0, failed: 0, emailConfigured: true })
    expect((await runPlanExpiryNow(admin)).message).toMatch(/nothing to send/)
  })
})
