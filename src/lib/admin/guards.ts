export function canChangeUserRole(params: {
  actorId: string
  targetId: string
  targetCurrentRole: 'user' | 'power' | 'admin'
  newRole: 'user' | 'power' | 'admin'
  adminCount: number
}): { ok: true } | { ok: false; error: string } {
  if (params.newRole !== 'admin' && params.targetId === params.actorId) {
    return { ok: false, error: 'Cannot demote your own admin role' }
  }
  if (
    params.newRole !== 'admin' &&
    params.targetCurrentRole === 'admin' &&
    params.adminCount <= 1
  ) {
    return { ok: false, error: 'Cannot remove the last admin' }
  }
  return { ok: true }
}

export function findDuplicateCouponCodes(codes: string[]): string | null {
  const seen = new Set<string>()
  for (const raw of codes) {
    const code = raw.trim().toUpperCase()
    if (!code) continue
    if (seen.has(code)) return code
    seen.add(code)
  }
  return null
}

/** Suspend and delete: never yourself, never an admin (demote first, so the last-admin rule applies). */
export function canRestrictUser(params: {
  actorId: string
  targetId: string
  targetRole: 'user' | 'power' | 'admin'
}): { ok: true } | { ok: false; error: string } {
  if (params.targetId === params.actorId) return { ok: false, error: 'You cannot do this to your own account' }
  if (params.targetRole === 'admin') return { ok: false, error: 'Change this admin to a normal user first' }
  return { ok: true }
}
