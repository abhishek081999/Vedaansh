// Routes that take ids or JSON bodies validate them before touching MongoDB.
// Source-level checks (route handlers import next-auth / mongoose).

import { readdirSync, readFileSync } from 'fs'
import { basename, join } from 'path'
import { describe, expect, it } from 'vitest'
import { brandLogoSchema } from '@/lib/security/validation'

const src = (path: string) => readFileSync(`src/app/api/${path}/route.ts`, 'utf8')

describe('id routes reject malformed ids before querying', () => {
  it.each([
    ['chart/delete', 1],
  ])('%s', (path, handlers) => {
    const code = src(path)
    expect(code.match(/if \(!isValidObjectId\(id\)\)/g)?.length).toBe(handlers)
  })

  it('clients/[id]: every handler validates the id param as an ObjectId', () => {
    const code = src('clients/[id]')
    expect(code).toMatch(/const params = z\.object\(\{ id: objectIdSchema \}\)/)
    expect(code.match(/\bparams,\s+paramsError\b/g)?.length).toBe(4) // GET, PATCH, POST, DELETE
  })

  it('client remedy ids are ObjectIds', () => {
    expect(readFileSync('src/lib/services/clients.ts', 'utf8')).toMatch(/remedyId:\s+objectIdSchema\.optional\(\)/)
  })
})

describe('admin routes', () => {
  const dir = 'src/app/api/admin'
  const routes = readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter(name => basename(name) === 'route.ts')

  it('covers the admin route tree', () => {
    expect(routes.length).toBeGreaterThanOrEqual(17)
  })

  it.each(routes)('%s uses the admin wrapper on every handler', (name) => {
    const code = readFileSync(join(dir, name), 'utf8')
    const handlers = code.match(/^export (?:async function|const) (?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b/gm) ?? []
    expect(handlers.length).toBeGreaterThan(0)
    expect(code).toContain("import { defineAdminRoute } from '@/lib/api/defineAdminRoute'")
    expect(code.match(/= defineAdminRoute\(/g)).toHaveLength(handlers.length)
    if (name.includes('[id]')) {
      expect(code).toContain('z.object({ id: objectIdSchema })')
      expect(code.match(/\bparams,\s+paramsError: \{ status: 404/g)).toHaveLength(handlers.length)
    }
  })
})

describe('auth routes', () => {
  it.each([
    ['signup', 'POST', 'authSignup', 'SignupSchema'],
    ['forgot-password', 'POST', 'authForgotPassword', 'ForgotPasswordSchema'],
    ['reset-password', 'POST', 'authResetPassword', 'ResetPasswordSchema'],
    ['verify', 'POST', 'authVerify', 'VerifyBodySchema'],
    ['verify-email', 'GET', 'authVerifyEmail', null],
    ['refresh-plan', 'GET', 'userRead', null],
  ])('%s uses its auth service and security preset', (slug, method, preset, schema) => {
    const code = src(`auth/${slug}`)
    expect(code).toContain(`export const ${method} = defineRoute(`)
    expect(code).toContain(`security: routeSecurityPresets.${preset}()`)
    expect(code).toContain("from '@/lib/services/auth'")
    expect(code).toContain(slug === 'refresh-plan' ? 'auth: true' : 'auth: false, skipSession: true')
    if (schema) expect(code).toContain(`body: ${schema}`)
  })
})

describe('body schemas', () => {
  it('toggle-public validates chartId', () => {
    expect(src('chart/toggle-public')).toMatch(/body: defaultChartBodySchema\b/)
    expect(src('user/default-chart')).toMatch(/body: defaultChartBodySchema\b/)
  })

  it('send-email requires a single valid address', () => {
    expect(src('chart/send-email')).toMatch(/body: SendEmailBodySchema\b/)
    expect(readFileSync('src/lib/services/chartExport.ts', 'utf8')).toMatch(/z\.email\(/)
  })

  it('chart/list parses page and limit', () => {
    expect(src('chart/list')).toMatch(/query: ChartListQuerySchema\b/)
    expect(src('chart/search')).toMatch(/query: chartSearchQuerySchema\b/)
  })

  it('user/me PATCH validates preferences and the brand logo', () => {
    expect(src('user/me')).toMatch(/body: UserPatchSchema\b/)
    const code = readFileSync('src/lib/services/account.ts', 'utf8')
    expect(code).toMatch(/brandLogoSchema\.safeParse/)
    expect(code).toMatch(/code: 'invalid_logo'/)
    expect(code).toMatch(/language:\s+pref\(z\.enum\(LOCALES\)\)/)
  })
})

describe('bulk export', () => {
  it('validates chart ids and filters by the Chart owner field (userId)', () => {
    expect(src('chart/bulk-export')).toMatch(/body: BulkExportBodySchema\b/)
    const service = readFileSync('src/lib/services/chartExport.ts', 'utf8')
    expect(service).toMatch(/_id: \{ \$in: chartIds \},\s+userId\b/)
    // `user` is not a Chart field: with strictQuery off it matched no charts at all.
    expect(service).not.toMatch(/\buser: userId\b/)
  })
})

describe('brandLogoSchema', () => {
  it('accepts http(s) links and clearing values', () => {
    expect(brandLogoSchema.safeParse('https://example.com/logo.png').success).toBe(true)
    expect(brandLogoSchema.safeParse(' http://example.com/a.png ').data).toBe('http://example.com/a.png')
    expect(brandLogoSchema.safeParse('').success).toBe(true)
    expect(brandLogoSchema.safeParse(null).success).toBe(true)
  })

  it('rejects HTML, other schemes and very long links', () => {
    expect(brandLogoSchema.safeParse('<img src=x onerror=alert(1)>').success).toBe(false)
    expect(brandLogoSchema.safeParse('javascript:alert(1)').success).toBe(false)
    expect(brandLogoSchema.safeParse('data:image/png;base64,AAAA').success).toBe(false)
    expect(brandLogoSchema.safeParse(`https://example.com/${'a'.repeat(2048)}`).success).toBe(false)
    expect(brandLogoSchema.safeParse(42).success).toBe(false)
  })
})

describe('user/me returns only profile fields', () => {
  it('selects a fixed list without tokens, payment ids or the password hash', () => {
    const code = readFileSync('src/lib/services/account.ts', 'utf8')
    const fields = code.match(/const PROFILE_FIELDS =\s*'([^']+)'/)?.[1].split(' ') ?? []
    expect(fields).toContain('preferences')
    for (const secret of ['passwordHash', 'verificationToken', 'verificationExpires', 'resetToken', 'razorpayCustomerId']) {
      expect(fields).not.toContain(secret)
    }
    // the hash is read only to answer hasPassword, then dropped
    expect(code).toMatch(/const \{ passwordHash, \.\.\.user \} = doc/)
  })
})

describe('numerology routes', () => {
  it.each([
    ['calendar', 'GET', 'muhurtaRead', 'gold'],
    ['premium', 'POST', 'userWrite', null],
    ['save-to-client', 'POST', 'clientsWrite', 'platinum'],
    ['saved', 'GET', 'chartRead', null],
    ['saved', 'POST', 'chartWrite', null],
    ['saved/[id]', 'GET', 'chartRead', null],
    ['saved/[id]', 'DELETE', 'chartWrite', null],
  ])('%s %s uses the required preset and plan', (path, method, preset, plan) => {
    const code = src(`numerology/${path}`)
    expect(code).toContain(`export const ${method} = defineRoute(`)
    const handler = code.split(`export const ${method} = defineRoute(`)[1].split('export const ')[0]
    expect(handler).toContain(`security: routeSecurityPresets.${preset}()`)
    expect(handler).not.toContain('auth: false')
    if (plan) expect(handler).toContain(`plan: '${plan}'`)
    else expect(handler).not.toContain('plan:')
    if (path === 'saved/[id]') {
      expect(code).toContain('z.object({ id: objectIdSchema })')
      expect(handler).toContain('params, paramsError')
    }
  })
})

describe('saved Kundali Milan routes', () => {
  it('validate ids, query and body, and scope every query to the owner', () => {
    expect(src('milan/[id]')).toContain('z.object({ id: objectIdSchema })')
    expect(src('milan/list')).toContain('query: MilanListQuerySchema')
    expect(src('milan/save')).toContain('body: SaveMilanSchema')
    const service = readFileSync('src/lib/services/milan.ts', 'utf8')
    const queries = service.match(/KundaliMilan\.(find|findOne|countDocuments|deleteOne)\([^)]*\)/g) ?? []
    expect(queries.length).toBeGreaterThanOrEqual(5)
    for (const q of queries) expect(q).toMatch(/userId|filter/)
    expect(service).toMatch(/const filter: Record<string, unknown> = \{ userId \}/)
  })
})

describe('saved chart routes', () => {
  it('save, open, edit and notes validate input and need a signed-in owner', () => {
    expect(src('chart/save')).toContain('body: SaveChartSchema')
    expect(src('chart/save')).not.toContain('auth: false') // no more charts without an owner
    expect(src('chart/[id]')).toContain('z.object({ id: objectIdSchema })')
    expect(src('chart/[id]')).toContain('body: UpdateChartSchema')
    const notes = src('chart/notes')
    expect(notes).toContain('query: chartNoteGetQuerySchema')
    expect(notes).toContain('body: chartNotePostSchema')
    expect(notes).toContain('query: chartNoteDeleteQuerySchema')
    expect(notes).toMatch(/if \(note\.dashaTag\)[\s\S]*requirePlanGate\(userId, 'platinum'\)/)
    const service = readFileSync('src/lib/services/charts.ts', 'utf8')
    for (const q of service.match(/Chart\.(findOne|findOneAndUpdate|updateMany|countDocuments)\(\{[^}]*\}/g) ?? []) {
      expect(q).toContain('userId')
    }
  })
})

describe('readings routes', () => {
  it('every topic uses defineReadingRoute (auth-aware preset, shared body, runReading)', () => {
    const topics = [
      'career', 'relationship', 'interpretation', 'planet',
      'nakshatra', 'ai-prompt', 'milan', 'milan-report',
    ]
    for (const topic of topics) {
      expect(src(`readings/${topic}`)).toMatch(/export const POST = defineReadingRoute\(/)
    }
    const handler = readFileSync('src/lib/readings/handler.ts', 'utf8')
    expect(handler).toContain('auth: false')
    expect(handler).toMatch(/security:\s*\(userId\)\s*=>\s*routeSecurityPresets\.readings\(Boolean\(userId\)\)/)
    expect(handler).toContain('readingBodySchema')
    expect(handler).toContain('runReading')
    // Milan report still gates Gold inside the build (not a defineRoute plan gate).
    expect(src('readings/milan-report')).toMatch(/plan === 'free'/)
  })
})

describe('remaining chart compute and export routes', () => {
  it('calculate, public, relocate, ACG, varshaphal and exports use defineRoute + services', () => {
    expect(src('chart/calculate')).toMatch(/security:\s*\(userId\)\s*=>\s*routeSecurityPresets\.chartCalculate/)
    expect(src('chart/calculate')).toContain('auth: false')
    expect(src('chart/public')).toContain('query: PublicChartQuerySchema')
    expect(src('chart/relocate')).toContain('body: relocateBodySchema')
    expect(src('chart/astrocartography')).toContain('query: AstrocartographyQuerySchema')
    expect(src('chart/acg-transits')).toContain('plan: \'gold\'')
    expect(src('chart/varshaphal')).toContain('body: VarshaphalSchema')
    expect(src('chart/export')).toContain('plan: \'gold\'')
    expect(src('chart/export-xlsx')).toContain('plan: \'gold\'')
    expect(src('chart/send-email')).toContain('plan: \'platinum\'')
    expect(src('chart/bulk-export')).toContain('plan: \'platinum\'')
    expect(src('chart/bulk-import')).toContain('routeSecurityPresets.chartImport()')
    expect(src('chart/template')).toContain('auth: false')
    const compute = readFileSync('src/lib/services/chartCompute.ts', 'utf8')
    expect(compute).toContain('calculateChartForViewer')
    expect(compute).toContain('Retry-After')
    const exp = readFileSync('src/lib/services/chartExport.ts', 'utf8')
    expect(exp).toContain('bulkImportCharts')
    expect(exp).toContain('exportChartHtml')
  })
})

describe('transit routes', () => {
  it.each([
    ['transit', 'GET', 'public'],
    ['transit/aspects', 'GET', 'teaser'],
    ['transit/calendar', 'GET', 'teaser'],
    ['transit/eclipses', 'GET', 'public'],
    ['transit/forecast', 'POST', 'teaser'],
    ['transit/moon', 'POST', 'public'],
    ['transit/nadi-triggers', 'POST', 'teaser'],
    ['transit/moorthy', 'GET', 'public'],
    ['transit/sade-sati', 'GET', 'public'],
    ['transit/slow-spans', 'GET', 'public'],
    ['transits/planets', 'GET', 'public'],
  ])('%s declares its schema and access policy on defineRoute', (path, method, access) => {
    const code = src(path)
    expect(code).toContain(`export const ${method} = defineRoute(`)
    expect(code).toContain('security: routeSecurityPresets.publicEphemeris()')
    expect(code).toMatch(method === 'POST' ? /body: \w+Schema/ : /query: \w+Schema/)
    if (access === 'gold') {
      expect(code).toContain("plan: 'gold'")
      expect(code).not.toContain('auth: false')
    } else if (access === 'teaser') {
      // Signed in; Free gets a server-trimmed preview, Gold the full report.
      expect(code).not.toContain('auth: false')
      expect(code).not.toContain('plan:')
      expect(code).toContain('isFreePlan(userId)')
      expect(code).toMatch(/\w+Preview\(/)
    } else {
      expect(code).toContain('auth: false')
      expect(code).not.toContain('plan:')
    }
  })
})

describe('payment and subscription routes', () => {
  it('checkout, verify, request, pricing and coupon use defineRoute + payment service', () => {
    expect(src('payment/checkout')).toContain('body: CheckoutSchema')
    expect(src('payment/verify')).toContain('body: VerifySchema')
    expect(src('payment/request')).toContain('body: PaymentRequestSchema')
    expect(src('subscription/pricing')).toContain('auth: false')
    expect(src('subscription/coupon/validate')).toContain('auth: false')
    expect(src('subscription/coupon/validate')).toContain('body: ValidateCouponSchema')
    const service = readFileSync('src/lib/services/payment.ts', 'utf8')
    expect(service).toContain('createCheckoutOrder')
    expect(service).toContain('verifyPayment')
    expect(service).toContain('timingSafeEqual')
    expect(service).toMatch(/metadata\.data\.userId !== userId/)
    expect(service).toContain('code: \'coupon_invalid\'')
  })
})

describe('remaining route access contracts', () => {
  it.each([
    ['atlas/search', 'GET', 'atlasSearch', 'anonymous'],
    ['feature-requests', 'GET', 'userRead', 'optional'],
    ['feature-requests', 'POST', 'featureRequest', 'signed-in'],
    ['feature-requests/[id]/vote', 'POST', 'featureVote', 'signed-in'],
    ['feature-requests/[id]/vote', 'DELETE', 'featureVote', 'signed-in'],
    ['horoscope/daily', 'GET', 'publicEphemeris', 'anonymous'],
    ['marriage/gochar-windows', 'GET', 'publicEphemeris', 'gold'],
    ['muhurta/report', 'POST', 'muhurtaRead', 'signed-in'],
    ['muhurta/timeline', 'GET', 'muhurtaRead', 'optional'],
    ['muhurta/m1', 'GET', 'muhurtaRead', 'optional'],
    ['muhurta/m1/today', 'GET', 'muhurtaRead', 'optional'],
    ['nakshatra/moon-calendar', 'GET', 'publicEphemeris', 'anonymous'],
    ['nakshatra/returns', 'GET', 'muhurtaRead', 'gold'],
    ['nakshatra/slow-transits', 'GET', 'muhurtaRead', 'signed-in'],
    ['panchang', 'GET', 'publicEphemeris', 'anonymous'],
    ['panchang/festivals', 'GET', 'publicEphemeris', 'anonymous'],
    ['remedies/practices', 'GET', 'userRead', 'gold'],
    ['remedies/practices', 'POST', 'userWrite', 'gold'],
    ['remedies/practices/[id]', 'PATCH', 'userWrite', 'gold'],
    ['remedies/practices/[id]', 'DELETE', 'userWrite', 'gold'],
    ['user/account', 'DELETE', 'userDelete', 'signed-in'],
    ['user/export', 'GET', 'userExport', 'signed-in'],
    ['vastu/export', 'POST', 'chartHeavy', 'gold'],
    ['webhooks/razorpay', 'POST', 'webhook', 'anonymous'],
  ])('%s %s retains its security preset and access', (path, method, preset, access) => {
    const handler = src(path).split(`export const ${method} = defineRoute(`)[1]?.split('export const ')[0] ?? ''
    expect(handler).toContain(`security: routeSecurityPresets.${preset}()`)
    expect(handler.includes('auth: false')).toBe(access === 'optional' || access === 'anonymous')
    expect(handler.includes('skipSession: true')).toBe(access === 'anonymous')
    expect(handler.includes("plan: 'gold'")).toBe(access === 'gold')
    if (path.includes('[id]')) expect(handler).toContain('params, paramsError')
  })
})
