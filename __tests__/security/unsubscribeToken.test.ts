import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createUnsubscribeToken, verifyUnsubscribeToken } from '@/lib/security/unsubscribeToken'
import { ADMIN_USER_HIDDEN_FIELDS, buildUserListPipeline } from '@/lib/services/adminUsersQuery'

describe('unsubscribe token', () => {
  const prev = process.env.AUTH_SECRET
  beforeEach(() => { process.env.AUTH_SECRET = 'test-secret' })
  afterEach(() => { process.env.AUTH_SECRET = prev })

  it('accepts its own token and rejects others', () => {
    const t = createUnsubscribeToken('64b000000000000000000001')
    expect(verifyUnsubscribeToken('64b000000000000000000001', t)).toBe(true)
    expect(verifyUnsubscribeToken('64b000000000000000000002', t)).toBe(false)
    expect(verifyUnsubscribeToken('64b000000000000000000001', 'x')).toBe(false)
  })

  it('changes with the secret', () => {
    const t = createUnsubscribeToken('64b000000000000000000001')
    process.env.AUTH_SECRET = 'other'
    expect(verifyUnsubscribeToken('64b000000000000000000001', t)).toBe(false)
  })
})

describe('admin user list pipeline', () => {
  const stages = JSON.stringify(buildUserListPipeline({ skip: 0, limit: 20 }))

  it('counts charts without loading them', () => {
    expect(stages).toContain('"$count":"n"')
  })

  it('hides tokens and password hash', () => {
    for (const field of Object.keys(ADMIN_USER_HIDDEN_FIELDS)) expect(stages).toContain(`"${field}":0`)
  })
})
