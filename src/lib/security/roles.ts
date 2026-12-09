// ─────────────────────────────────────────────────────────────
//  src/lib/security/roles.ts
//  User roles. `power` is a trusted user who sees study tools
//  (e.g. Prashna Essentials) but has no admin access.
// ─────────────────────────────────────────────────────────────

export const APP_ROLES = ['user', 'power', 'admin'] as const
export type AppRole = (typeof APP_ROLES)[number]

export function toAppRole(value: unknown): AppRole {
  return value === 'admin' || value === 'power' ? value : 'user'
}

/** Admin-curated study tools (Prashna Essentials, Question guide): admins and power users. */
export function canSeeStudyTools(role: unknown): boolean {
  return role === 'admin' || role === 'power'
}
