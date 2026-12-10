'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/muhurta/m1/useM1Text.ts
//  Turns the M1 engine's ids into display text: names of tithis,
//  nakshatras, yogas …, and one sentence per check.
// ─────────────────────────────────────────────────────────────

import { useCallback, useMemo } from 'react'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { grahaName, termHi } from '@/i18n/jyotish'
import { GRAHA_NAMES, NAKSHATRA_NAMES, type GrahaId } from '@/types/astrology'
import type { M1Check } from '@/lib/engine/muhurtaM1/analyze'
import { ABHIJIT, type WorkNature } from '@/lib/engine/muhurtaM1/tables'

export function useM1Text() {
  const t = useTranslations('muhurta.m1')
  const { lang, tag } = useLang()

  const lists = useMemo(() => ({
    tithi: t.raw('names.tithi') as string[],
    yoga: t.raw('names.yoga') as string[],
    month: t.raw('names.lunarMonth') as string[],
    sign: t.raw('names.sign') as string[],
    weekday: t.raw('names.weekday') as string[],
  }), [t])

  const nakshatra = useCallback((i: number) => {
    if (i === ABHIJIT) return t('names.abhijit')
    const en = NAKSHATRA_NAMES[i] ?? ''
    return lang === 'hi' ? termHi(en) : en
  }, [lang, t])

  const graha = useCallback((id: string) => grahaName(id as GrahaId, lang, GRAHA_NAMES[id as GrahaId] ?? id), [lang])

  const tithi = useCallback((n: number) => lists.tithi[n === 30 ? 15 : (n - 1) % 15], [lists])

  const nature = useCallback((n: WorkNature) => t(`natures.${n}.name`), [t])

  const clock = useCallback((ms: number, tz: string) => new Intl.DateTimeFormat(tag, {
    timeZone: tz, day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
  }).format(new Date(ms)), [tag])

  const time = useCallback((ms: number, tz: string) => new Intl.DateTimeFormat(tag, {
    timeZone: tz, hour: 'numeric', minute: '2-digit',
  }).format(new Date(ms)), [tag])

  /** One sentence per check; `yoga` / `karana` names come from the analysis facts. */
  const check = useCallback((c: M1Check, ctx: { yoga: number }): string[] => {
    const p = c.params ?? {}
    const s = (k: string) => String(p[k] ?? '')
    switch (c.id) {
      case 'tithiStrength': return [t('checks.tithiStrength', { strength: t(`names.strength.${s('strength')}`) })]
      case 'pakshaRandhra': return [t('checks.pakshaRandhra', { ghatis: s('ghatis') })]
      case 'parva': return [t(p.sankranti ? 'checks.parvaSankranti' : 'checks.parva')]
      case 'pradosha': return [t('checks.pradosha', { praharas: s('praharas') })]
      case 'yugadi': return [t('checks.yugadi', { name: t(`names.yugadi.${s('name')}`) })]
      case 'manuadi': return [t('checks.manuadi', { name: t(`names.manuadi.${s('name')}`) })]
      case 'nakshatraNature':
      case 'vaarNature': {
        const have = p.have as WorkNature
        if (!p.wanted) return [t('checks.nakshatraNatureGeneral', { have: nature(have), uses: t(`natures.${have}.uses`) })]
        return [t(`checks.${c.id}`, { have: nature(have), wanted: nature(p.wanted as WorkNature) })]
      }
      case 'mukha': return [t('checks.mukha', { mukha: t(`names.mukha.${s('mukha')}`), uses: t(`names.mukhaUses.${s('mukha')}`) })]
      case 'tara': {
        const out = [t('checks.tara', { tara: t(`names.tara.${s('tara')}`), triad: s('triad') })]
        if (p.part !== undefined) out.push(t('checks.taraPart', { part: t(`names.part.${s('part')}`) }))
        if (p.tara === 'janma') out.push(t('checks.taraJanma'))
        if (p.donation) out.push(t('checks.taraDonation', { donation: t(`names.donation.${s('donation')}`) }))
        return out
      }
      case 'vaarQuality': return [t('checks.vaarQuality', { quality: t(`names.vaarQuality.${s('quality')}`) })]
      case 'maleficYoga': return [t(p.whole ? 'checks.maleficYogaWhole' : 'checks.maleficYoga', { yoga: lists.yoga[ctx.yoga - 1], ghatis: s('ghatis') })]
      case 'beneficYoga': return [t('checks.beneficYoga', { yoga: lists.yoga[ctx.yoga - 1] })]
      case 'fixedKarana':
      case 'movableKarana': return [t(`checks.${c.id}`, { karana: t(`names.karana.${s('karana')}`) })]
      case 'bhadra': return [t('checks.bhadra', { loka: t(`names.loka.${s('loka')}`) }), t('checks.bhadraUses')]
      case 'ayana': return [t('checks.ayana', { ayana: t(`names.ayana.${s('ayana')}`) })]
      case 'lagnaNature': return [t('checks.lagnaNature', {
        mobility: t(`names.mobility.${s('mobility')}`),
        gender: t(`names.gender.${s('gender')}`),
        want: t(`names.want.${s('want')}`),
      })]
      case 'beneficsKendra':
      case 'maleficsUpachaya': {
        const list = s('list').split(',').filter(Boolean)
        return [list.length ? t(`checks.${c.id}`, { list: list.map(graha).join(', ') }) : t(`checks.${c.id}None`)]
      }
      case 'sirshodaya': return [t(c.status === 'good' ? 'checks.sirshodaya' : 'checks.sirshodayaNo')]
      default: return [t(`checks.${c.id}`)]
    }
  }, [t, lists, nature, graha])

  return { t, lang, tag, lists, nakshatra, graha, tithi, nature, clock, time, check }
}
