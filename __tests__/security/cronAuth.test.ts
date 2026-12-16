import { describe, expect, it } from 'vitest'
import { checkCronAuth } from '@/lib/security/cronAuth'

const secret = 'a'.repeat(64)

describe('checkCronAuth', () => {
  it('refuses every call when the secret is missing or too short', () => {
    expect(checkCronAuth(`Bearer ${secret}`, undefined)).toBe('not_configured')
    expect(checkCronAuth('Bearer short', 'short')).toBe('not_configured')
  })

  it('accepts only the exact bearer secret', () => {
    expect(checkCronAuth(`Bearer ${secret}`, secret)).toBe('ok')
    expect(checkCronAuth(`Bearer ${secret}x`, secret)).toBe('unauthorized')
    expect(checkCronAuth(secret, secret)).toBe('unauthorized')
    expect(checkCronAuth(`Basic ${secret}`, secret)).toBe('unauthorized')
    expect(checkCronAuth(null, secret)).toBe('unauthorized')
  })
})
