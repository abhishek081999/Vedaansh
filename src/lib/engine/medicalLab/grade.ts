// ─────────────────────────────────────────────────────────────
//  src/lib/engine/medicalLab/grade.ts
//  Per organ system, the four steps the classes add on top of the
//  combinations: the health perspective reversal (exalted = comfort and
//  late diagnosis, debilitated = the will to fight, 1-5-9 = treatment, not
//  escape), the severity ladder up to life-threatening, confirmation in
//  D3 / D6 / D9 / D27 / D30, and recovery (how fast, how fully).
//  Pure. Server only (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import { aspectsSign, houseOf, wrap } from '@/lib/engine/remedyWorkbench/util'
import { NAK_SYSTEMS, bi, type SystemKb, type SystemId } from '@/lib/engine/medicalLab/knowledge'
import { DUSTHANA, TRIKONA, type MedCtx } from '@/lib/engine/medicalLab/ctx'
import type { RuleHit } from '@/lib/engine/medicalLab/rules'
import type { KarmaPoint } from '@/lib/engine/medicalLab/special'

export type Severity = 'none' | 'mild' | 'moderate' | 'severe' | 'critical'
export const SEVERITIES: Severity[] = ['none', 'mild', 'moderate', 'severe', 'critical']

export interface LadderStep { rung: Severity; met: boolean; text: string }
export interface SeverityReport { level: Severity; steps: LadderStep[]; shifts: string[] }

export type VargaId = 'D3' | 'D6' | 'D9' | 'D27' | 'D30'
export interface VargaCheck { varga: VargaId; role: string; confirmed: boolean; evidence: string[] }
export interface VargaConfirm { checks: VargaCheck[]; confirmed: number; total: number }

export interface PerspectiveReport { notes: string[]; scoreAdj: number; fight: boolean; treatment: boolean }

export interface RecoveryReport {
  outlook: 'good' | 'partial' | 'hard'
  speed: 'fast' | 'steady' | 'slow'
  full: boolean
  for: string[]
  against: string[]
  text: string
}

export interface SystemGrade {
  perspective: PerspectiveReport
  vargas: VargaConfirm
  severity: SeverityReport
  recovery: RecoveryReport
}

export interface GradeInput {
  kb: SystemKb
  score: number
  dusthana: boolean
  hits: RuleHit[]
  karma: KarmaPoint[]
  active: boolean
  dashaLords: string[]
}

const VARGAS: VargaId[] = ['D3', 'D6', 'D9', 'D27', 'D30']
const VARGA_ROLE: Record<VargaId, ReturnType<typeof bi>> = {
  D3: bi('drekkana — body parts and the 22nd drekkana', 'द्रेष्काण — अंग और 22वां द्रेष्काण'),
  D6: bi('shashtamsha — disease and enemies', 'षष्ठांश — रोग और शत्रु'),
  D9: bi('navamsha — inner strength and the 64th navamsha', 'नवमांश — भीतरी बल और 64वां नवमांश'),
  D27: bi('bhamsha — whether the body has the strength to fight', 'भांश — शरीर में लड़ने की शक्ति है या नहीं'),
  D30: bi('trimshamsha — misfortune and disease', 'त्रिंशांश — दुर्भाग्य और रोग'),
}
const DEBIL: Record<string, number> = { Su: 7, Mo: 8, Ma: 4, Me: 12, Ju: 10, Ve: 6, Sa: 1 }
const MAL = ['Sa', 'Ma', 'Ra', 'Ke']

// ── Helpers ──

/** Planet sits in or aspects the organ house, or joins one of its karakas. */
function touchesSystem(c: MedCtx, id: string, kb: SystemKb): string | null {
  if (!c.g(id)) return null
  const h = kb.houses[0]
  const s = c.signOfHouse(h)
  const v = { p: c.gName(id), h: c.ord(h) }
  if (c.rashi(id) === s) return c.f(bi('{p} sits in the {h}', '{p} {h} भाव में'), v)
  if (c.aspects(id, s)) return c.f(bi('{p} aspects the {h}', '{p} की {h} भाव पर दृष्टि'), v)
  for (const k of kb.karakas) {
    if (k === id || !c.g(k)) continue
    if (c.conj(id, k)) return c.f(bi('{p} joins karaka {k}', '{p} कारक {k} के साथ'), { p: c.gName(id), k: c.gName(k) })
  }
  return null
}

const uniq = <T>(xs: T[]) => [...new Set(xs)]

// ── 1. Perspective reversal ──

export function perspective(c: MedCtx, kb: SystemKb, score: number): PerspectiveReport {
  const notes: string[] = []
  let scoreAdj = 0
  let fight = false
  let treatment = false
  const lords = uniq(kb.houses.map((h) => c.lordOf(h) as string))
  const actors = uniq([...kb.karakas, ...lords]).filter((p) => c.g(p) && !['Ra', 'Ke'].includes(p))
  const hasTrouble = score >= 2
  for (const p of actors) {
    const g = c.g(p)!
    if (c.exaltedOrOwn(p)) {
      const benefic = p === 'Ju' || p === 'Ve'
      notes.push(c.f(
        benefic
          ? bi('{p} is {d}: a benefic in a high place is the alarm here — it brings comfort and ignorance, so the trouble is taken lightly and found late.', '{p} {d} है: ऊंचे स्थान का शुभ ग्रह यहां अलार्म है — आराम और लापरवाही देता है, इसलिए समस्या हल्के में ली जाती है और देर से पकड़ी जाती है।')
          : bi('{p} is {d}: in health this brings comfort and ignorance — the trouble is taken lightly and found late.', '{p} {d} है: स्वास्थ्य में यह आराम और लापरवाही देता है — समस्या हल्के में ली जाती है और देर से पकड़ी जाती है।'),
        { p: c.gName(p), d: c.t(g.dignity === 'exalted' ? bi('exalted', 'उच्च') : bi('in its own sign', 'स्वराशि')) },
      ))
      if (hasTrouble) scoreAdj += benefic ? 0.5 : 0.25
    } else if (g.dignity === 'debilitated') {
      fight = true
      notes.push(c.f(bi('{p} is debilitated: it gives the will to fight — the person takes the disease seriously and keeps treating it.', '{p} नीच है: यह लड़ने की शक्ति देता है — व्यक्ति रोग को गंभीरता से लेता है और इलाज करता रहता है।'), { p: c.gName(p) }))
    }
  }
  kb.houses.forEach((h) => {
    const L = c.lordOf(h)
    if (TRIKONA.includes(c.house(L)) && ![6, 8].some((d) => c.lordOf(d) === L)) {
      treatment = true
      notes.push(c.f(bi('The {h} lord {p} sits in a trikona ({x}): a 1-5-9 link brings treatment and the right doctor — it does not prevent the disease.', '{h} भाव का स्वामी {p} त्रिकोण ({x}) में: 1-5-9 संबंध इलाज और सही डॉक्टर देता है — रोग को नहीं रोकता।'), { h: c.ord(h), p: c.gName(L), x: c.ord(c.house(L)) }))
    }
  })
  return { notes: uniq(notes), scoreAdj: Math.min(1, scoreAdj), fight, treatment }
}

// ── 2. Varga confirmation ──

export function vargaConfirm(c: MedCtx, kb: SystemKb): VargaConfirm {
  const checks: VargaCheck[] = []
  for (const v of VARGAS) {
    const list = c.chart.vargas?.[v]
    if (!list?.length) continue
    const pos = new Map(list.map((x) => [x.id as string, x.rashi as number]))
    const vAsc = c.vargaAsc(v)
    const organ = wrap(vAsc + kb.houses[0] - 1)
    const ev: string[] = []
    let pts = 0
    const vars = { v, h: c.ord(kb.houses[0]) }
    for (const m of MAL) {
      const r = pos.get(m)
      if (r == null) continue
      if (r === organ) { pts += 1; ev.push(c.f(bi('{p} in the {h} house of {v}', '{v} के {h} भाव में {p}'), { ...vars, p: c.gName(m) })) }
      else if ((m === 'Sa' || m === 'Ma') && aspectsSign(m, r, organ)) { pts += 0.5; ev.push(c.f(bi('{p} aspects the {h} house of {v}', '{v} के {h} भाव पर {p} की दृष्टि'), { ...vars, p: c.gName(m) })) }
    }
    for (const k of kb.karakas) {
      const r = pos.get(k)
      if (r == null || MAL.includes(k)) continue
      const withMal = MAL.filter((m) => pos.get(m) === r)
      if (withMal.length) { pts += 1; ev.push(c.f(bi('karaka {k} with {m} in {v}', '{v} में कारक {k} {m} के साथ'), { v, k: c.gName(k), m: withMal.map(c.gName).join(', ') })) }
      if (DEBIL[k] === r) { pts += 1; ev.push(c.f(bi('karaka {k} debilitated in {v}', '{v} में कारक {k} नीच'), { v, k: c.gName(k) })) }
      const hk = houseOf(r, vAsc)
      if (DUSTHANA.includes(hk) && (withMal.length || DEBIL[k] === r)) { pts += 0.5; ev.push(c.f(bi('karaka {k} in the {h} of {v}', '{v} के {h} भाव में कारक {k}'), { v, k: c.gName(k), h: c.ord(hk) })) }
    }
    checks.push({ varga: v, role: c.t(VARGA_ROLE[v]), confirmed: pts >= 2, evidence: ev })
  }
  return { checks, confirmed: checks.filter((x) => x.confirmed).length, total: checks.length }
}

// ── 3. Severity ladder ──

function nakAgrees(c: MedCtx, id: SystemId, kb: SystemKb, karma: KarmaPoint[]): string | null {
  const k = karma.find((x) => x.systems.includes(id))
  if (k) return c.f(bi('{l} ({n}) points to this organ', '{l} ({n}) इसी अंग की ओर'), { l: k.label, n: k.nakshatra })
  for (const p of kb.karakas) {
    const g = c.g(p)
    if (g && NAK_SYSTEMS[g.nakshatraIndex]?.includes(id)) return c.f(bi('karaka {p} sits in {n}, a nakshatra of this organ', 'कारक {p} {n} में, इसी अंग का नक्षत्र'), { p: c.gName(p), n: c.nakName(g.nakshatraIndex) })
  }
  return null
}

function sixthTie(c: MedCtx, kb: SystemKb): boolean {
  const l6 = c.lordOf(6)
  return kb.houses.some((h) => c.house(c.lordOf(h)) === 6 || c.house(l6) === h || c.lordOf(h) === l6)
    || kb.karakas.some((k) => c.g(k) && c.house(k) === 6)
}

function eighthTie(c: MedCtx, kb: SystemKb): boolean {
  const l8 = c.lordOf(8)
  return kb.houses.some((h) => c.house(c.lordOf(h)) === 8 || c.house(l8) === h || c.lordOf(h) === l8)
}

export function severityLadder(c: MedCtx, inp: GradeInput, vargas: VargaConfirm): SeverityReport {
  const { kb, score, hits, karma, active } = inp
  const risk = hits.filter((r) => r.tone === 'risk')
  const lagnaAffl = c.houseAffl(1).score >= 2 || c.afflicted(c.lordOf(1))
  const moonAffl = c.afflicted('Mo') || c.moonWeak
  const sa = touchesSystem(c, 'Sa', kb), ra = touchesSystem(c, 'Ra', kb)
  const nak = nakAgrees(c, kb.id, kb, karma)

  const mild = score >= 2 || risk.length > 0
  const moderate = mild && ((sixthTie(c, kb) && moonAffl) || risk.some((r) => r.weight >= 2) || score >= 3.5)
  const main = kb.houses[0]
  const linked = DUSTHANA.includes(main) || c.dusthanaLink(main).length > 0
    || kb.karakas.some((k) => c.g(k) && DUSTHANA.includes(c.house(k)) && c.planetAffl(k).score >= 2)
  const severe = moderate && linked && score >= 6 && (!!sa || !!ra || risk.some((r) => r.weight === 3) || score >= 7.5)
  const critical = severe && lagnaAffl && moonAffl && active && !!nak && vargas.confirmed >= 2

  const t = (en: string, hi: string) => c.t(bi(en, hi))
  const steps: LadderStep[] = [
    { rung: 'mild', met: mild, text: mild
      ? t('The organ house or a karaka is afflicted, or a combination for it is present.', 'अंग भाव या कारक पीड़ित, या उसका कोई योग मौजूद।')
      : t('No affliction on the organ house, its karakas, or its combinations.', 'अंग भाव, कारकों या योगों पर कोई पीड़ा नहीं।') },
    { rung: 'moderate', met: moderate, text: t('Tied to the 6th with a weak or afflicted Moon (keeps coming back), or a moderate combination.', 'छठे से जुड़ाव और कमज़ोर या पीड़ित चंद्र (बार-बार लौटता है), या मध्यम योग।') },
    { rung: 'severe', met: severe, text: c.f(bi('Linked to 6/8/12 and pressed by Saturn / Rahu{x}, a severe combination, or a very high score.', '6/8/12 से जुड़ा और शनि / राहु का दबाव{x}, गंभीर योग, या बहुत ऊंचा अंक।'), { x: [sa, ra].filter(Boolean).length ? ` (${[sa, ra].filter(Boolean).join('; ')})` : '' }) },
    { rung: 'critical', met: critical, text: c.f(bi('Severe, and also: lagna afflicted ({l}), Moon afflicted ({m}), dasha active ({d}), nakshatra agrees ({n}), confirmed in two or more vargas ({v}).', 'गंभीर, और साथ में: लग्न पीड़ित ({l}), चंद्र पीड़ित ({m}), दशा सक्रिय ({d}), नक्षत्र सहमत ({n}), दो या अधिक वर्गों में पुष्टि ({v})।'), {
      l: yes(c, lagnaAffl), m: yes(c, moonAffl), d: yes(c, active), n: nak ?? yes(c, false), v: `${vargas.confirmed}/${vargas.total}`,
    }) },
  ]

  let idx = critical ? 4 : severe ? 3 : moderate ? 2 : mild ? 1 : 0
  const shifts: string[] = []
  if (idx >= 1 && idx < 3 && vargas.confirmed >= 3) {
    idx += 1
    shifts.push(c.f(bi('Moved up one step: the same affliction repeats in {n} of {t} vargas.', 'एक सीढ़ी ऊपर: वही पीड़ा {t} में से {n} वर्गों में दोहराती है।'), { n: vargas.confirmed, t: vargas.total }))
  }
  if (idx >= 2 && idx < 4 && c.jupiterOn(c.signOfHouse(kb.houses[0])) && !eighthTie(c, kb) && vargas.confirmed <= 1) {
    idx -= 1
    shifts.push(c.f(bi('Moved down one step: Jupiter protects the {h} and there is no 8th-house link — manageable.', 'एक सीढ़ी नीचे: गुरु {h} भाव की रक्षा करता है और अष्टम से जुड़ाव नहीं — संभालने योग्य।'), { h: c.ord(kb.houses[0]) }))
  }
  return { level: SEVERITIES[idx], steps, shifts }
}

const yes = (c: MedCtx, b: boolean) => c.t(b ? bi('yes', 'हां') : bi('no', 'नहीं'))

// ── 4. Recovery ──

export function recovery(c: MedCtx, inp: GradeInput, persp: PerspectiveReport): RecoveryReport {
  const { kb, hits, dashaLords, dusthana } = inp
  const pro: string[] = []
  const con: string[] = []
  const organSign = c.signOfHouse(kb.houses[0])
  const t = (en: string, hi: string) => c.t(bi(en, hi))

  if (c.jupiterOn(organSign)) pro.push(c.f(bi('Jupiter aspects or sits in the {h}', 'गुरु की {h} भाव पर दृष्टि या स्थिति'), { h: c.ord(kb.houses[0]) }))
  if (c.g('Mo') && c.jupiterOn(c.rashi('Mo'))) pro.push(t('Jupiter protects the Moon', 'गुरु चंद्र की रक्षा करता है'))
  if (c.strong(c.lordOf(1)) && !c.afflicted(c.lordOf(1))) pro.push(c.f(bi('strong lagna lord {p}', 'बलवान लग्नेश {p}'), { p: c.gName(c.lordOf(1)) }))
  const benDasha = dashaLords.find((l) => (['Ju', 'Ve', 'Me'].includes(l) && !c.afflicted(l)) || (l === 'Mo' && c.waxing && !c.afflicted('Mo'))
    || ([1, 5, 9].some((h) => c.lordOf(h) === l) && ![6, 8, 12].some((h) => c.lordOf(h) === l)))
  if (benDasha) pro.push(c.f(bi('benefic dasha running ({p})', 'शुभ दशा चल रही ({p})'), { p: c.gName(benDasha) }))
  if (persp.fight) pro.push(t('a debilitated karaka gives the will to fight', 'नीच कारक लड़ने की शक्ति देता है'))
  if (persp.treatment) pro.push(t('1-5-9 link: treatment and the right doctor come', '1-5-9 संबंध: इलाज और सही डॉक्टर मिलते हैं'))
  if (!dusthana) pro.push(t('not tied to 6, 8 or 12 — the trouble stays temporary', '6, 8 या 12 से जुड़ाव नहीं — समस्या अस्थायी रहती है'))

  const sa = touchesSystem(c, 'Sa', kb), ra = touchesSystem(c, 'Ra', kb), ma = touchesSystem(c, 'Ma', kb)
  if (sa) con.push(c.f(bi('Saturn dominates ({x}) — slow, chronic', 'शनि हावी ({x}) — धीमा, पुराना'), { x: sa }))
  if (ra) con.push(c.f(bi('Rahu dominates ({x}) — spreads, toxic', 'राहु हावी ({x}) — फैलाव, विषाक्त'), { x: ra }))
  const eighthNow = dashaLords.find((l) => c.lordOf(8) === l || (c.g(l) && c.house(l) === 8))
  if (eighthNow) con.push(c.f(bi('the 8th is active through the dasha of {p}', '{p} की दशा से अष्टम सक्रिय'), { p: c.gName(eighthNow) }))
  if (c.weak('Ju') || c.afflicted('Ju')) con.push(t('Jupiter is weak or afflicted — little healing support', 'गुरु कमज़ोर या पीड़ित — उपचार में कम सहारा'))
  if (eighthTie(c, kb)) con.push(t('the organ house is tied to the 8th — chronic tendency', 'अंग भाव अष्टम से जुड़ा — पुरानेपन की प्रवृत्ति'))

  const net = pro.length - con.length * 1.25
  const outlook: RecoveryReport['outlook'] = net >= 1.5 ? 'good' : net >= -2.5 ? 'partial' : 'hard'

  // Speed: Saturn slow (TB: six months), Mars fast (pneumonia), nakshatra of the Moon or dasha lord.
  const naks = uniq(['Mo', ...dashaLords].map((p) => c.g(p)?.nakshatraIndex).filter((n): n is number => n != null))
  let speed: RecoveryReport['speed'] = sa ? 'slow' : ma && !ra ? 'fast' : 'steady'
  if (naks.includes(21)) { speed = 'slow'; con.push(t('Shravana (Vishnu) on the Moon or dasha lord — the person nurses the illness; recovery is slow', 'चंद्र या दशा स्वामी पर श्रवण (विष्णु) — व्यक्ति बीमारी को पालता है; रिकवरी धीमी')) }
  else if (naks.includes(0) && !sa) { speed = 'fast'; pro.push(t('Ashwini on the Moon or dasha lord — sudden illness, sudden healing', 'चंद्र या दशा स्वामी पर अश्विनी — अचानक रोग, अचानक हीलिंग')) }
  if (naks.includes(26)) pro.push(t('Revati (Pushan) — if recovery stalls, change the treatment', 'रेवती (पूषा) — रिकवरी रुके तो इलाज बदलें'))

  const full = !eighthTie(c, kb) && !hits.some((r) => r.tone === 'risk' && (r.weight === 3 || r.literal)) && outlook !== 'hard'
  const text = c.f(bi('Recovery {o}, {s}; {f}.', 'रिकवरी {o}, {s}; {f}।'), {
    o: c.t({ good: bi('likely', 'संभावित'), partial: bi('partial', 'आंशिक'), hard: bi('hard', 'कठिन') }[outlook]),
    s: c.t({ fast: bi('quick', 'जल्दी'), steady: bi('at a steady pace', 'सामान्य गति से'), slow: bi('slow', 'धीमी') }[speed]),
    f: c.t(full ? bi('the body can return to normal', 'शरीर सामान्य हो सकता है') : bi('it may leave a lasting effect that needs management', 'स्थायी असर छोड़ सकता है जिसे संभालना होगा')),
  })
  return { outlook, speed, full, for: uniq(pro), against: uniq(con), text }
}

export function gradeSystem(c: MedCtx, inp: GradeInput): SystemGrade {
  const p = perspective(c, inp.kb, inp.score)
  const v = vargaConfirm(c, inp.kb)
  const s = severityLadder(c, { ...inp, score: inp.score + p.scoreAdj }, v)
  const r = recovery(c, inp, p)
  return { perspective: p, vargas: v, severity: s, recovery: r }
}

