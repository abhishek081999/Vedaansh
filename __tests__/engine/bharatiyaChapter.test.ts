// __tests__/engine/bharatiyaChapter.test.ts
// The full chapter (book pages 386–519) checked against a chart. Pure data only.

import { describe, expect, it } from 'vitest'
import { BJ_TOPICS, readBharatiyaChapterFor, type BjFullChart } from '@/lib/engine/bharatiyaJyotish/rules'
import { buildRCtx, shayanadiAvastha } from '@/lib/engine/bharatiyaJyotish/rules/ctx'
import { ruleFocus } from '@/lib/engine/bharatiyaJyotish/rules/focus'
import { BJ_AREAS, areaClashes, gist, splitRule } from '@/lib/engine/bharatiyaJyotish/rules/personal'
import type { BjGraha, BjGrahaPos } from '@/lib/engine/bharatiyaJyotish'
import type { Rashi } from '@/types/astrology'

const g = (id: BjGraha, rashi: number, degree: number, extra: Partial<BjGrahaPos> = {}): BjGrahaPos => ({
  id, rashi: rashi as Rashi, degree, lonSidereal: (rashi - 1) * 30 + degree, isRetro: false, isCombust: false, ...extra,
})

const chart = (extra: Partial<BjFullChart> = {}): BjFullChart => ({
  ascRashi: 1,
  isDay: true,
  grahas: [
    g('Su', 5, 15), g('Mo', 9, 20), g('Ma', 10, 5), g('Me', 10, 12), g('Ju', 7, 10), g('Ve', 10, 20),
    g('Sa', 8, 3, { isRetro: true }), g('Ra', 4, 8), g('Ke', 10, 8),
  ],
  d9: { Su: 1, Mo: 4, Ma: 10, Me: 6, Ju: 4, Ve: 12, Sa: 7, Ra: 3, Ke: 9 },
  gender: 'male',
  birthHour: 10, sunriseHour: 6, ascDegree: 12, ascD9: 4, moonNak: 19, moonNakRun: 0.5, moonSpeed: 13,
  vargaCharts: { D2: { lagna: 5, pos: { Su: 5, Ju: 5 } }, D7: { lagna: 3, pos: { Me: 9 } }, D12: { lagna: 4, pos: { Mo: 2 } } },
  ...extra,
})

describe('Bharatiya Jyotish chapter reading', () => {
  it('has unique topic and rule ids', () => {
    const topics = new Set(BJ_TOPICS.map((t) => t.id))
    expect(topics.size).toBe(BJ_TOPICS.length)
    for (const t of BJ_TOPICS) {
      const ids = t.rules.map((r) => r.id)
      expect(new Set(ids).size, t.id).toBe(ids.length)
    }
  })

  it('checks every rule without throwing, in both languages', () => {
    for (const lang of ['en', 'hi'] as const) {
      const r = readBharatiyaChapterFor(chart(), lang)
      expect(r.totals.topics).toBe(BJ_TOPICS.length)
      expect(r.totals.rules).toBeGreaterThan(900)
      expect(r.totals.checked).toBeGreaterThan(500)
      expect(r.totals.hits).toBeGreaterThan(20)
      for (const p of r.parts) for (const t of p.topics) {
        expect(t.title.length).toBeGreaterThan(0)
        for (const rule of t.rules) expect(rule.text.length, rule.id).toBeGreaterThan(0)
      }
    }
  })

  it('keeps Hindi text free of English words', () => {
    const r = readBharatiyaChapterFor(chart(), 'hi')
    const leaks: string[] = []
    for (const p of r.parts) for (const t of p.topics) {
      for (const s of [t.title, t.intro ?? '', ...t.notes, ...t.derived, ...t.rules.map((x) => x.text)]) {
        if (/[A-Za-z]{4,}/.test(s)) leaks.push(`${t.id}: ${s.slice(0, 80)}`)
      }
    }
    expect(leaks).toEqual([])
  })

  it('never applies the study-only sets', () => {
    const r = readBharatiyaChapterFor(chart({ gender: 'female' }))
    const topic = (id: string) => r.parts.flatMap((p) => p.topics).find((t) => t.id === id)!
    for (const id of ['jaraj', 'widowhood', 'ayu-yogas']) {
      expect(topic(id).rules.every((x) => x.applies === null), id).toBe(true)
    }
  })

  it('marks the running dasha: house-lord dasha and the one antardasha', () => {
    // Aries lagna: Saturn rules the 10th and 11th.
    const r = readBharatiyaChapterFor(chart({ dasha: { md: 'Sa', ad: 'Me', birthMd: 'Ke' } }))
    const topic = (id: string) => r.parts.flatMap((p) => p.topics).find((t) => t.id === id)!
    expect(topic('dasha-general').rules.filter((x) => x.id.startsWith('dh') && x.applies).map((x) => x.id)).toEqual(['dh10', 'dh11'])
    expect(topic('dasha-general').derived[0]).toMatch(/Saturn.*10 and 11.*Mercury/)
    expect(topic('antardasha').rules.filter((x) => x.applies).map((x) => x.id)).toEqual(['ad-Sa-Me'])
    // No dasha known: those rules are checked and not met, never reference.
    const none = readBharatiyaChapterFor(chart())
    const t2 = none.parts.flatMap((p) => p.topics).find((t) => t.id === 'antardasha')!
    expect(t2.rules.every((x) => x.applies === false)).toBe(true)
  })

  it('works out the shayanadi avastha and the sleeping-Mars eye rule', () => {
    // Mars at Capricorn 5°: nakshatra 21, 2nd navamsha, planet no. 3 → 126; + Moon nakshatra 20
    // + ghati 11 (4 h after sunrise) + lagna 1 = 158; 158 mod 12 = 2 → Upaveshana.
    expect(shayanadiAvastha(chart(), 'Ma')).toBe(2)
    // Mars at Aries 5° in the lagna, born 8.5 h after sunrise: 1×3×2 + 20 + 22 + 1 = 49 → 1, Shayana.
    const sleeping = chart({ birthHour: 14.5, grahas: chart().grahas.map((p) => (p.id === 'Ma' ? g('Ma', 1, 5) : p)) })
    expect(shayanadiAvastha(sleeping, 'Ma')).toBe(1)
    const eyes = (c: BjFullChart) => readBharatiyaChapterFor(c).parts.flatMap((p) => p.topics).find((t) => t.id === 'eyes')!
    expect(eyes(sleeping).rules.find((r) => r.id === 'ey8')?.applies).toBe(true)
    expect(eyes(sleeping).derived[0]).toMatch(/Shayana/)
    expect(eyes(chart()).rules.find((r) => r.id === 'ey8')?.applies).toBe(false)
    // No birth time: not decided, but still not met.
    expect(shayanadiAvastha(chart({ birthHour: undefined }), 'Ma')).toBeUndefined()
  })

  it('checks the woman\'s chart only for women', () => {
    const male = readBharatiyaChapterFor(chart()).parts.find((p) => p.id === 'women')!
    expect(male.topics.every((t) => t.checked === 0)).toBe(true)
    const female = readBharatiyaChapterFor(chart({ gender: 'female' })).parts.find((p) => p.id === 'women')!
    expect(female.topics[0].checked).toBeGreaterThan(0)
  })

  it('reads the 7th lord in its house and Jaimini span lines', () => {
    const r = readBharatiyaChapterFor(chart())
    const topic = (id: string) => r.parts.flatMap((p) => p.topics).find((t) => t.id === id)!
    // Aries lagna: Venus rules the 7th and sits in the 10th.
    expect(topic('seventh-lord').rules.find((x) => x.applies)?.id).toBe('vl10')
    expect(topic('jaimini-ayu').derived.length).toBeGreaterThanOrEqual(2)
    expect(topic('maraka').derived[0]).toMatch(/Venus/)
  })

  it('splits a rule into its result and its reason', () => {
    expect(splitRule('The Moon and Jupiter together anywhere: wealthy.', 'en')).toEqual({ result: 'Wealthy', because: 'The Moon and Jupiter together anywhere' })
    expect(splitRule('Blocks: Ketu in the 7th aspected by Venus: little marital happiness.', 'en')).toEqual({ result: 'Little marital happiness', because: 'Ketu in the 7th aspected by Venus' })
    expect(splitRule('Bankrupt: the 8th lord in the 4th and a weak lagna lord.', 'en')).toEqual({ result: 'Bankrupt', because: 'the 8th lord in the 4th and a weak lagna lord' })
    expect(splitRule('Much happiness from the father: a benefic 10th lord.', 'en').result).toBe('Much happiness from the father')
    expect(splitRule('सप्तमेश शुभग्रह से दृष्ट हो तो विवाह सुख।', 'hi')).toEqual({ result: 'विवाह सुख', because: 'सप्तमेश शुभग्रह से दृष्ट हो' })
    expect(splitRule('स्वामी पुरुषग्रह हो तो पुत्र और स्त्रीग्रह हो तो कन्याएँ।', 'hi').because).toBeNull()
    expect(splitRule('A male lord: sons; a female one: daughters.', 'en').because).toBeNull()
    expect(splitRule('दिवालिया: द्वितीयेश 9 में हो; परंतु मंगल एकादश में हो तो योग खंडित।', 'hi').result).toBe('दिवालिया')
  })

  it('reads the chart for its owner: areas, dasha, planets, no danger topics, no Hindi leak', () => {
    const danger = ['arishta', 'gand', 'arishta-bhang', 'jaraj', 'wife-death', 'longevity', 'maraka', 'jaimini-ayu', 'ayu-yogas', 'eighth-lord', 'widowhood']
    expect(BJ_AREAS.flatMap((a) => a.topics).filter((id) => danger.includes(id))).toEqual([])
    const known = new Set(BJ_TOPICS.map((t) => t.id))
    expect(BJ_AREAS.flatMap((a) => a.topics).filter((id) => !known.has(id))).toEqual([])

    const dasha = { md: 'Sa' as const, ad: 'Me' as const, birthMd: 'Ve' as const }
    const en = readBharatiyaChapterFor(chart({ dasha }), 'en').personal
    expect(en.lagna).toBe('Aries')
    expect(en.dasha?.md).toBe('Saturn')
    expect(en.dasha?.lines.map((l) => l.id)).toContain('ad-Sa-Me')
    expect(en.areas).toHaveLength(BJ_AREAS.length)
    const all = en.areas.flatMap((a) => a.lines)
    expect(all.length).toBe(en.counts.good + en.counts.bad + en.counts.mixed)
    for (const k of ['good', 'bad', 'mixed'] as const) for (const l of en.brief[k]) expect(l.tone).toBe(k)
    expect(en.planets.find((p) => p.id === 'Su')?.lines.map((l) => l.id)).toContain('ps-Su-5')

    const hi = readBharatiyaChapterFor(chart({ dasha }), 'hi').personal
    const strings = [hi.lagna, hi.moon, hi.dasha?.md, ...hi.areas.flatMap((a) => [a.title, ...a.lines.flatMap((l) => [l.result, l.because, l.topic])]),
      ...hi.planets.flatMap((p) => [p.name, p.sign, p.dignityLabel, ...p.lines.flatMap((l) => [l.result, l.because])])]
    expect(strings.filter((x) => x && /[A-Za-z]{4,}/.test(x))).toEqual([])
  })

  it('weighs each life area and times it by the coming antardashas', () => {
    const periods = [
      { md: 'Ve' as const, ad: 'Ve' as const, start: '2026-01-01T00:00:00.000Z', end: '2029-05-01T00:00:00.000Z' },
      { md: 'Ve' as const, ad: 'Su' as const, start: '2029-05-01T00:00:00.000Z', end: '2030-05-01T00:00:00.000Z' },
      { md: 'Ve' as const, ad: 'Ju' as const, start: '2030-05-01T00:00:00.000Z', end: '2033-01-01T00:00:00.000Z' },
    ]
    const shadbala = { Ve: { rupas: 7.2, required: 5.5 }, Ju: { rupas: 4, required: 6.5 } }
    const p = readBharatiyaChapterFor(chart({ periods, shadbala, dasha: { md: 'Ve', ad: 'Ve', birthMd: 'Ve' } }), 'en').personal
    // Aries rising: Venus rules the 7th, so marriage is tied to Venus–Venus.
    const marriage = p.areas.find((a) => a.id === 'marriage')!
    expect(marriage.windows[0]).toMatchObject({ md: 'Venus', ad: 'Venus', weight: 'both' })
    expect(p.dasha?.activates).toContain('marriage')
    // Jupiter (9th lord, karaka of fortune) is below its minimum: quoted in rupas.
    const fortune = p.areas.find((a) => a.id === 'fortune')!
    expect(fortune.strength.factors.join(' ')).toMatch(/4\.00 rupas, needs 6\.50/)
    for (const a of p.areas) expect(['strong', 'moderate', 'weak']).toContain(a.strength.band)
    expect(p.planets.find((g) => g.id === 'Ve')?.shadbala).toEqual({ rupas: 7.2, required: 5.5 })
    const hi = readBharatiyaChapterFor(chart({ periods, shadbala }), 'hi').personal
    const leak = hi.areas.flatMap((a) => [...a.strength.factors, ...a.windows.flatMap((w) => [w.md, w.ad])]).filter((x) => /[A-Za-z]{4,}/.test(x))
    expect(leak).toEqual([])
  })

  it('writes a summary per area, a remedy where there are cautions, and a timeline', () => {
    const periods = [
      { md: 'Ve' as const, ad: 'Ve' as const, start: '2026-01-01T00:00:00.000Z', end: '2029-05-01T00:00:00.000Z' },
      { md: 'Ve' as const, ad: 'Sa' as const, start: '2029-05-01T00:00:00.000Z', end: '2032-07-01T00:00:00.000Z' },
      { md: 'Su' as const, ad: 'Su' as const, start: '2032-07-01T00:00:00.000Z', end: '2032-10-19T00:00:00.000Z' },
    ]
    for (const lang of ['en', 'hi'] as const) {
      const p = readBharatiyaChapterFor(chart({ periods }), lang).personal
      for (const a of p.areas) {
        expect(a.summary.length, a.id).toBeGreaterThan(10)
        if (a.counts.bad > 0) expect(a.remedy?.steps.length, a.id).toBeGreaterThan(0)
        else expect(a.remedy).toBeNull()
      }
      expect(p.timeline).toHaveLength(3)
      // Aries rising: Venus rules the 2nd and 7th, so Venus–Venus stirs wealth and marriage with both lords.
      expect(p.timeline[0].areas).toEqual(expect.arrayContaining([{ id: 'wealth', weight: 'both' }, { id: 'marriage', weight: 'both' }]))
      if (lang === 'en') expect(p.areas.find((a) => a.id === 'marriage')!.summary).toMatch(/^Marriage looks .*Venus–Venus period \(2026–2029\)/)
      if (lang === 'hi') {
        const strings = p.areas.flatMap((a) => [a.summary, a.remedy?.why, a.remedy?.planet, ...(a.remedy?.steps ?? [])])
        expect(strings.filter((x) => x && /[A-Za-z]{4,}/.test(x))).toEqual([])
      }
    }
  })

  it('shortens long trait lists, notes clashing rules, and sums up each planet', () => {
    expect(gist('Wealthy, respected, long-lived, well-mannered')).toBe('Wealthy, respected, long-lived…')
    expect(gist('Wealthy')).toBe('Wealthy')
    const line = (id: string, tone: 'good' | 'bad', result: string) => ({ id, result, because: 'x', tone, topic: 'T' })
    const clashes = areaClashes([line('a1', 'good', 'Wealthy'), line('a2', 'bad', 'Poor')], 'weak')
    expect(clashes).toEqual([{ topic: 'T', good: 'Wealthy', bad: 'Poor', lean: 'bad' }])
    expect(areaClashes([line('a1', 'good', 'Wealthy')], 'strong')).toEqual([])

    for (const lang of ['en', 'hi'] as const) {
      const p = readBharatiyaChapterFor(chart({ shadbala: { Su: { rupas: 7, required: 6.5 } } }), lang).personal
      const sun = p.planets.find((g) => g.id === 'Su')!
      if (lang === 'en') expect(sun.summary).toMatch(/^Sun in Leo, house 5, .*shadbala 7\.00 rupas \(needs 6\.50\)\. In this sign: .* In this house: /)
      else expect(sun.summary).not.toMatch(/[A-Za-z]{4,}/)
    }
  })

  it('finds the houses and planets behind a met rule, for the chart', () => {
    // Aries rising: Saturn in the 8th, Venus (7th lord) in the 10th, Mars and Mercury in the 10th.
    const x = buildRCtx(chart(), 'en')
    expect(ruleFocus(x, 'The 7th lord in the 6th, 8th or 12th with Saturn: no marriage.')).toEqual({ houses: [7, 8, 10], planets: ['Sa', 'Ve'] })
    expect(ruleFocus(x, 'Mars in the 10th house: wealthy.')).toEqual({ houses: [10], planets: ['Ma'] })
    // "8th from the Moon" is a position from the Moon, not the 8th house.
    expect(ruleFocus(x, 'A day birth with a malefic 8th from the Moon.').houses).toEqual([9])
    const r = readBharatiyaChapterFor(chart(), 'en')
    const met = r.parts.flatMap((p) => p.topics.flatMap((t) => t.rules)).filter((x) => x.applies)
    expect(met.filter((x) => x.focus?.houses.length).length / met.length).toBeGreaterThan(0.85)
    expect(r.parts.flatMap((p) => p.topics.flatMap((t) => t.rules)).filter((x) => !x.applies && x.focus)).toEqual([])
  })
})
