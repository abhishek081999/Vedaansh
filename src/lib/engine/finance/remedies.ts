// ─────────────────────────────────────────────────────────────
//  src/lib/engine/finance/remedies.ts
//  Remedies and muhurta for money, from the finance analysis. Pure.
//
//  Which planets: the lords of the 2nd and 11th (wealth held, gains),
//  of the 5th and 9th (the Dhana-yoga trikonas, BPHS), Jupiter as dhana
//  karaka, and the running period lords when the period is weak. Each
//  gets a need from how its money house reads and its own state; the
//  remedies themselves are the planet teachings already in
//  planetaryRemedies.ts. Muhurta: the peak money windows, as date
//  ranges for the muhurta finder (BUSINESS).
// ─────────────────────────────────────────────────────────────

import type { EngineLang } from '@/lib/engine/lang'
import { getPlanetRemedyTeaching } from '@/lib/engine/planetaryRemedies'
import type { MoneyHouse } from '@/lib/engine/finance/bhava'
import type { FGraha, House } from '@/lib/engine/finance/input'
import { sayer, type Say } from '@/lib/engine/finance/say'
import { src, type SourceRef } from '@/lib/engine/finance/sources'
import type { MoneyPeriod } from '@/lib/engine/finance/timeline'
import type { MoneyWindows } from '@/lib/engine/finance/windows'
import type { Dignity, GrahaData } from '@/types/astrology'

export type MoneyRole = 'lord-2' | 'lord-11' | 'lord-5' | 'lord-9' | 'karaka' | 'md' | 'ad'
export type RemedyNeed = 'high' | 'moderate' | 'low'

export interface FinanceRemedy {
  planet: FGraha
  roles: MoneyRole[]
  need: RemedyNeed
  /** Vedaansh weighting of the reasons below. */
  score: number
  reasons: string[]
  /** First items of the planet's remedy teaching, in the reader's language. */
  teaching: { deities: string[]; spiritual: string[]; donation: string[]; seva: string[]; behavioral: string[] }
}

export interface FinanceMuhurta {
  kind: 'peak' | 'soon'
  /** Muhurta finder purpose. */
  purpose: 'BUSINESS'
  /** 'YYYY-MM-DD', inclusive. */
  from: string
  to: string
}

export interface FinanceRemedies {
  planets: FinanceRemedy[]
  muhurta: FinanceMuhurta[]
  refs: SourceRef[]
}

const HOUSE_ROLE: Partial<Record<House, MoneyRole>> = { 2: 'lord-2', 11: 'lord-11', 5: 'lord-5', 9: 'lord-9' }
const BAD_DIGNITY: Partial<Record<Dignity, number>> = { debilitated: 2, great_enemy: 1, enemy: 0.5 }
const DUSTHANA: readonly number[] = [6, 8, 12]

const ROLE_EN: Record<MoneyRole, string> = {
  'lord-2': 'lord of the 2nd',
  'lord-11': 'lord of the 11th',
  'lord-5': 'lord of the 5th',
  'lord-9': 'lord of the 9th',
  karaka: 'dhana karaka',
  md: 'running mahadasha lord',
  ad: 'running antardasha lord',
}

interface Acc { roles: Set<MoneyRole>; score: number; reasons: string[] }

function pad(n: number) {
  return String(n).padStart(2, '0')
}

/** Last day of a 'YYYY-MM' month. */
function monthEnd(ym: string): string {
  const [y, m] = ym.split('-').map(Number)
  return `${ym}-${pad(new Date(Date.UTC(y, m, 0)).getUTCDate())}`
}

export function buildFinanceRemedies(
  input: {
    houses: MoneyHouse[]
    grahas: readonly GrahaData[]
    current: MoneyPeriod | null
    windows: MoneyWindows | null
    now: Date
  },
  lang: EngineLang = 'en',
): FinanceRemedies {
  const say: Say = sayer(lang)
  const acc = new Map<FGraha, Acc>()
  const get = (id: FGraha) => {
    let a = acc.get(id)
    if (!a) acc.set(id, (a = { roles: new Set(), score: 0, reasons: [] }))
    return a
  }
  const role = (r: MoneyRole) => say.t(`rem.role.${r}`, ROLE_EN[r])

  for (const h of input.houses) {
    const r = HOUSE_ROLE[h.house]
    if (!r) continue
    const a = get(h.lord)
    a.roles.add(r)
    if (h.band === 'weak') {
      a.score += 2
      a.reasons.push(say.t('rem.house-weak', 'The {o} house, which it rules, reads weak.', { o: say.o(h.house) }))
    } else if (h.band === 'mixed') {
      a.score += 1
      a.reasons.push(say.t('rem.house-mixed', 'The {o} house, which it rules, reads mixed.', { o: say.o(h.house) }))
    }
    if (DUSTHANA.includes(h.lordHouse)) {
      a.score += 1
      a.reasons.push(say.t('rem.lord-dusthana', 'As {role} it sits in the {o} house, a house of loss.', { role: role(r), o: say.o(h.lordHouse) }))
    }
  }

  get('Ju').roles.add('karaka')

  const cur = input.current
  if (cur && (cur.band === 'weak' || cur.band === 'mixed')) {
    const w = cur.band === 'weak' ? 1.5 : 0.75
    const reason = cur.band === 'weak'
      ? say.t('rem.period-weak', 'The running {md}–{ad} period reads weak for money.', { md: say.g(cur.md), ad: say.g(cur.ad) })
      : say.t('rem.period-mixed', 'The running {md}–{ad} period reads mixed for money.', { md: say.g(cur.md), ad: say.g(cur.ad) })
    for (const [id, r] of [[cur.md, 'md'], [cur.ad, 'ad']] as const) {
      const a = get(id)
      a.roles.add(r)
      a.score += w
      if (!a.reasons.includes(reason)) a.reasons.push(reason)
    }
  }

  // The planet's own state, once per planet.
  for (const [id, a] of acc) {
    const g = input.grahas.find(x => x.id === id)
    if (!g) continue
    const d = BAD_DIGNITY[g.dignity]
    if (d) {
      a.score += d
      a.reasons.push(say.t(`rem.dig.${g.dignity}`, g.dignity === 'debilitated' ? 'It is debilitated.' : 'It sits in an enemy sign.'))
    }
    if (g.isCombust && id !== 'Su') {
      a.score += 1
      a.reasons.push(say.t('rem.combust', 'It is combust.'))
    }
  }

  const needOf = (s: number): RemedyNeed => (s >= 3 ? 'high' : s >= 1.5 ? 'moderate' : 'low')
  const planets: FinanceRemedy[] = [...acc.entries()]
    .map(([planet, a]) => {
      const t = getPlanetRemedyTeaching(planet, lang)
      return {
        planet,
        roles: [...a.roles],
        need: needOf(a.score),
        score: Math.round(a.score * 100) / 100,
        reasons: a.reasons,
        teaching: {
          deities: t.deities.slice(0, 3),
          spiritual: t.spiritual.slice(0, 2),
          donation: t.donation.slice(0, 2),
          seva: t.seva.slice(0, 2),
          behavioral: t.behavioral.slice(0, 3),
        },
      }
    })
    .sort((x, y) => y.score - x.score)

  const muhurta: FinanceMuhurta[] = []
  const today = input.now.toISOString().slice(0, 10)
  for (const w of input.windows?.windows ?? []) {
    if (w.kind !== 'peak' || muhurta.length >= 2) continue
    const from = `${w.start}-01` < today ? today : `${w.start}-01`
    muhurta.push({ kind: 'peak', purpose: 'BUSINESS', from, to: monthEnd(w.end) })
  }
  if (muhurta.length === 0) {
    const to = new Date(input.now.getTime() + 30 * 86400_000).toISOString().slice(0, 10)
    muhurta.push({ kind: 'soon', purpose: 'BUSINESS', from: today, to })
  }

  return {
    planets,
    muhurta,
    refs: [src('bphs', 'Dhana yogas'), src('bphs', 'Karakas of the houses'), src('vedaansh')],
  }
}
