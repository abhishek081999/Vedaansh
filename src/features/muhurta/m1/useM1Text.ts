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
import { ANANDADI_YOGAS as YOGA28_IDS, BAANA_RULES, type Baana } from '@/lib/engine/muhurtaM1/yogaTables'

export function useM1Text() {
  const t = useTranslations('muhurta.m1')
  const { lang, tag } = useLang()

  const lists = useMemo(() => ({
    tithi: t.raw('names.tithi') as string[],
    yoga: t.raw('names.yoga') as string[],
    month: t.raw('names.lunarMonth') as string[],
    sign: t.raw('names.sign') as string[],
    weekday: t.raw('names.weekday') as string[],
    yoga28: t.raw('names.yoga28') as string[],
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

  const yoga28 = useCallback((id: string) => {
    const i = (YOGA28_IDS as readonly string[]).indexOf(id)
    return lists.yoga28[i] ?? id
  }, [lists])

  /** Chapter 3 checks: one sentence, plus notes on cancellation, journeys and regions. */
  const yogaCheck = useCallback((c: M1Check): string[] => {
    const p = c.params ?? {}
    const s = (k: string) => String(p[k] ?? '')
    const planet = (k: string) => graha(s(k))
    const sign = (k: string) => lists.sign[Number(p[k]) - 1] ?? ''
    const out: string[] = []
    switch (c.id) {
      case 'siddhaYoga': out.push(t('checks.siddhaYoga', { group: t(`names.tithiGroup.${s('group')}`) })); break
      case 'amritaSiddhi':
        out.push(t('checks.amritaSiddhi'))
        if (p.guruPushya) out.push(t('checks.guruPushya'))
        break
      case 'saptashalaka': out.push(t('checks.saptashalaka', { list: s('list').split(',').map(graha).join(', ') })); break
      case 'amritaSiddhiExcept': out.push(t('checks.amritaSiddhiExcept', { purpose: t(`purposes.${s('purpose')}`) })); break
      case 'madhusarpisha': out.push(t('checks.madhusarpisha', { tithi: lists.tithi[Number(p.tithi) - 1] ?? '' })); break
      case 'masaShoonyaRashi': out.push(t('checks.masaShoonyaRashi', { sign: sign('sign') })); break
      case 'tithiShoonyaLagna': out.push(t('checks.tithiShoonyaLagna', { sign: sign('sign') })); break
      case 'anandadi': out.push(t(c.status === 'good' ? 'checks.anandadiGood' : 'checks.anandadiBad', { yoga: yoga28(s('yoga')) })); break
      case 'baana': {
        const b = s('baana') as Baana
        const rule = BAANA_RULES[b]
        const name = t(`names.baana.${b}`)
        out.push(t('checks.baana', { baana: name, degree: s('degree') }))
        out.push(t('checks.baanaRule', {
          baana: name,
          purpose: t(`purposes.${rule.purpose}`),
          weekday: lists.weekday[rule.vaar],
          time: t(`names.baanaTime.${rule.time}`),
        }))
        const why = s('why').split(',').filter(Boolean)
        if (why.length) out.push(t('checks.baanaWhy', { why: why.map(w => t(`names.baanaWhy.${w}`)).join(', ') }))
        break
      }
      case 'maharashtraBaana': out.push(t('checks.maharashtraBaana', { baana: t(`names.baana.${s('baana')}`) })); break
      case 'holashtaka':
        out.push(t('checks.holashtaka'))
        if (p.regional) out.push(t('checks.holashtakaRegional'))
        break
      case 'raviYoga':
      case 'aadal':
      case 'vidal': out.push(t(`checks.${c.id}`, { count: s('count') })); break
      case 'eclipseNakshatra': out.push(t('checks.eclipseNakshatra', {
        kind: t(`names.eclipseKind.${s('kind')}`), cls: t(`names.eclipseCls.${s('cls')}`), months: s('months'),
      })); break
      case 'eclipseDays': out.push(t('checks.eclipseDays', { kind: t(`names.eclipseKind.${s('kind')}`), rule: t(`names.eclipseRule.${s('rule')}`) })); break
      case 'maleficNakshatra': {
        const key = { in: 'maleficIn', entering: 'maleficEntering', left: 'maleficLeft' }[s('where')] ?? 'maleficIn'
        out.push(t(`checks.${key}`, { planet: planet('planet') }))
        break
      }
      case 'planetaryWar': out.push(t('checks.planetaryWar', { a: planet('a'), b: planet('b') })); break
      case 'combustion': {
        const key = { combust: 'combustCombust', before: 'combustBefore', after: 'combustAfter' }[s('phase')] ?? 'combustCombust'
        out.push(t(`checks.${key}`, { planet: planet('planet') }), t('checks.combustionList'))
        break
      }
      case 'jupiterLeo':
        out.push(t(p.navamsha ? 'checks.jupiterLeoNavamsha' : p.magha ? 'checks.jupiterLeoMagha' : 'checks.jupiterLeo'))
        if (p.region) out.push(t('checks.jupiterLeoRegion'))
        if (p.nullified) out.push(t('checks.jupiterLeoNullified'))
        break
      case 'jupiterCapricorn':
        out.push(t('checks.jupiterCapricorn'))
        if (!p.region) out.push(t('checks.jupiterCapricornAway'))
        if (p.wells) out.push(t('checks.jupiterCapricornWells'))
        break
      case 'agniVasa': {
        const loka = s('loka')
        out.push(t('checks.agniVasa', {
          tithi: s('tithi'), vaar: s('vaar'), sum: s('sum'), remainder: s('remainder'), loka: t(`names.agniLoka.${loka}`),
        }))
        out.push(t(loka === 'sky' ? 'checks.agniVasaSky' : loka === 'patala' ? 'checks.agniVasaPatala' : 'checks.agniVasaEarth'))
        if (c.status === 'info') out.push(t('checks.agniVasaNote'))
        break
      }
      case 'punyaKala': out.push(t('checks.punyaKala', { kind: t(`names.sankranti.${s('kind')}`), sign: sign('sign') })); break
      default: out.push(t(`checks.${c.id}`))
    }
    if (p.cancelledBy) out.push(t('checks.cancelledBy', { by: t(`names.cancel.${s('cancelledBy')}`) }))
    if (p.south) out.push(t('checks.panchakaSouth'))
    if (p.journey) out.push(t('checks.journeyStress'))
    if (p.regional && c.id !== 'holashtaka') out.push(t('checks.regionalMadhya'))
    if (p.exempt) out.push(t('checks.exempt'))
    return out
  }, [t, lists, graha, yoga28])

  /** Chapter 4 transit and Chapter 5 samskara checks. Status-specific sentences are `<id><Status>`. */
  const ch45Check = useCallback((c: M1Check): string[] => {
    const p = c.params ?? {}
    const s = (k: string) => String(p[k] ?? '')
    const planets = (k: string) => s(k).split(',').filter(Boolean).map(graha).join(', ')
    const cap = c.status.charAt(0).toUpperCase() + c.status.slice(1)
    const values = {
      planet: p.planet ? graha(s('planet')) : '',
      list: planets('list') || planets('malefics'),
      sign: p.sign ? lists.sign[Number(p.sign) - 1] ?? '' : '',
      house: s('house'), night: s('night'), month: s('month'), year: s('year'), days: s('days'),
      want: s('want'), max: s('max'),
      varna: p.varna ? t(`names.varna.${s('varna')}`) : '',
      shakha: p.shakha ? t(`names.shakha.${s('shakha')}`) : '',
    }
    const say = (key: string) => t(`checks.${key}`, values)
    switch (c.id) {
      case 'transit': {
        const out = [t(p.good ? (s('vedha') ? 'checks.transitVedha' : 'checks.transitGood') : 'checks.transitBad', {
          ...values, list: planets('vedha'),
        })]
        if (p.planet !== 'Ra' && p.planet !== 'Ke') {
          out.push(t('checks.transitStrength', {
            strength: t(`names.transitStrength.${s('strength')}`),
            dignity: t(`names.dignity.${s('dignity')}`),
            bindus: p.bindus !== '' && p.bindus != null ? t('checks.transitBindus', { bindus: s('bindus') }) : '',
          }))
        }
        if (p.afflicted) out.push(t('checks.transitAfflicted'))
        if (p.hemmed) out.push(t('checks.transitHemmed'))
        if (p.key && p.planet !== 'Mo') out.push(t('checks.transitKey'))
        return out
      }
      case 'shuddhiEmphasis': return [t(p.emphasis === 'chandra' ? 'checks.shuddhiChandra' : 'checks.shuddhiTara')]
      case 'samskaraStage': return [t(p.early ? 'checks.samskaraEarly' : 'checks.samskaraLater')]
      case 'lagnaFromJanma': return [t(p.house === 1 ? 'checks.lagnaJanma1' : 'checks.lagnaJanma8')]
      case 'nightCount': return [say(`nightCount${cap}`), t('checks.nightChild')]
      case 'monthLord': return [say(`monthLord${cap}`)]
      case 'ageDays': return c.status === 'good' ? [say('ageDays')] : [say('ageDays'), t('checks.ageDaysOther')]
      case 'ageMonths': return p.needSex ? [say('ageMonths'), t('checks.needSex')] : [say('ageMonths')]
      case 'ageYears': return [say(c.status === 'avoid' ? 'ageYearsAvoid' : 'ageYears')]
      case 'upanayanaAge': return [say(c.status === 'caution' ? 'upanayanaAgeLate' : 'upanayanaAge')]
      case 'solarMonth': {
        const out = [say(p.best ? 'solarMonthBest' : `solarMonth${cap}`)]
        if (p.gemini) out.push(t('checks.solarMonthGemini'))
        return out
      }
      case 'dayPart': return [say(p.part === 0 ? 'dayPartNight' : `dayPart${cap}`)]
      case 'samskaraNakshatra': return p.punarvasuBrahmin ? [say('samskaraNakshatraAvoid'), t('checks.punarvasuBrahmin')] : [say(`samskaraNakshatra${cap}`)]
      case 'samskaraWeekday': return p.samaTuesday ? [say('samskaraWeekdayGood'), t('checks.samaTuesday')] : [say(`samskaraWeekday${cap}`)]
      case 'samskaraMalefics': return [say('samskaraMalefics')]
      default: return [t.has(`checks.${c.id}${cap}`) ? say(`${c.id}${cap}`) : say(c.id)]
    }
  }, [t, lists, graha])

  /** Chapter 6 marriage checks; sentences live under `checks.m`. */
  const marriageCheck = useCallback((c: M1Check): string[] => {
    const p = c.params ?? {}
    const s = (k: string) => String(p[k] ?? '')
    const planets = (k: string) => s(k).split(',').filter(Boolean).map(graha).join(', ')
    const cap = c.status.charAt(0).toUpperCase() + c.status.slice(1)
    const m = (key: string, v?: Record<string, string | number>) => t(`checks.m.${key}`, v)
    const who = p.who ? t(`couple.${s('who')}`) : ''
    switch (c.id) {
      case 'dosha': {
        const d = s('dosha')
        const name = t(`names.dashaDosha.${d}`)
        const out = [m(`dosha.${d}`, {
          name, list: planets('list'),
          result: s('result').split(',').filter(Boolean).map(r => t(`names.lattaResult.${r}`)).join(', '),
          yoga: p.yoga ? lists.yoga[Number(p.yoga) - 1] ?? '' : '', count: s('count'),
        })]
        if (p.pada) out.push(m('quarter'))
        if (p.charana) out.push(m('charana'))
        if (p.navamsha55) out.push(m('navamsha55'))
        if (p.reduced) out.push(m('reduced'))
        if (p.regional) out.push(m(`regional.${d}`))
        return out
      }
      case 'doshaCount': return [m(Number(p.present) ? 'doshaCount' : 'doshaNone', { present: s('present'), need: s('need') })]
      case 'kartari': return p.worse ? [m('kartari', { house: s('house'), list: planets('list') }), m('kartariWorse')] : [m('kartari', { house: s('house'), list: planets('list') })]
      case 'kulika': return [m('kulika', { muhurta: s('muhurta'), part: t(`names.dayNight.${s('part')}`) })]
      case 'eclipseStar': return [m('eclipseStar', { kind: t(`names.eclipseKind.${s('kind')}`) })]
      case 'marriageMonth': {
        const out = [m(`marriageMonth${cap === 'Info' ? 'Caution' : cap}`, { sign: lists.sign[Number(p.sign) - 1] ?? '' })]
        if (p.local) out.push(m('localMonth'))
        return out
      }
      case 'marriageNakshatra': return [m(p.emergency ? 'marriageNakshatraEmergency' : `marriageNakshatra${cap}`)]
      case 'marriageKarana': return [m(`marriageKarana${cap}`, { karana: t(`names.karana.${s('karana')}`) })]
      case 'marriageBadHouses': {
        if (c.status === 'good') return [m('marriageBadHousesGood')]
        const list = s('list').split(',').map(e => {
          const [id, h] = e.split(':')
          return `${id === 'lord' ? t('checks.m.lagnaLord') : graha(id)} ${h}`
        }).join(', ')
        return [m('marriageBadHouses', { list })]
      }
      case 'vishwaBala': return [m('vishwaBala', { bala: new Intl.NumberFormat(tag).format(Number(p.bala)), grade: t(`names.vishwaGrade.${s('grade')}`) })]
      case 'marriageNavamsha': return [m(`marriageNavamsha${cap}`, { sign: lists.sign[Number(p.sign) - 1] ?? '' })]
      case 'eventLagna': return [m(`eventLagna${cap}`, { sign: lists.sign[Number(p.sign) - 1] ?? '' })]
      case 'dwiragamanaSun': return [m(`dwiragamanaSun${cap}`, { sign: lists.sign[Number(p.sign) - 1] ?? '' })]
      case 'tribala': {
        const out = [m('tribala', { who, planet: graha(s('planet')), house: s('house'), cls: t(`names.tribalaClass.${s('cls')}`) })]
        if (s('cls') === 'malefic' && p.strength === 'strong') out.push(m('tribalaStrong'))
        if (s('cls') === 'benefic' && p.strength === 'weak') out.push(m('tribalaWeak'))
        if (s('cls') === 'poojya') out.push(m('tribalaPoojya'))
        return out
      }
      case 'tribalaNoChart': return [m('tribalaNoChart', { who })]
      case 'janma8': return [m('janma8', { who, house: s('house'), what: t(`checks.m.what.${s('what')}`), from: t(`checks.m.from.${s('from')}`) })]
      case 'godhooli': return c.status === 'good' ? [m('godhooliGood')]
        : [m('godhooliBlocked', { list: s('list').split(',').map(k => t(`checks.m.godhooliBlock.${k}`)).join(', ') })]
      case 'praveshaTime': return [m(`pravesha.${s('unit')}${cap}`, { n: s('n') })]
      case 'dwiragamanaTransit': return [m(`dwiragamanaTransit${cap}`, { planet: graha(s('planet')), house: s('house') })]
      default: {
        const v = { list: planets('list'), days: s('days'), count: s('count'), n: s('n'), malefic: s('malefic'), benefic: s('benefic'), part: s('part') }
        return [t.has(`checks.m.${c.id}${cap}`) ? m(`${c.id}${cap}`, v) : m(c.id, v)]
      }
    }
  }, [t, lists, graha, tag])

  /** Chapters 7–11 activity checks; sentences live under `checks.a`. */
  const activityCheck = useCallback((c: M1Check): string[] => {
    const p = c.params ?? {}
    const s = (k: string) => String(p[k] ?? '')
    const planets = (k: string) => s(k).split(',').filter(Boolean).map(graha).join(', ')
    const cap = c.status.charAt(0).toUpperCase() + c.status.slice(1)
    const a = (key: string, v?: Record<string, string | number>) => t(`checks.a.${key}`, v)
    const dik = (k: string) => t(`names.dik.${s(k)}`)
    const card = (k: string) => t(`names.cardinal.${s(k)}`)
    switch (c.id) {
      case 'deathNews': return [a('deathNews', { news: t(`names.deathNews.${s('news')}`) })]
      case 'activityLagna': case 'activityNavamsha':
        return [a(`${c.id}${cap}`, { sign: lists.sign[Number(p.sign) - 1] ?? '' })]
      case 'activityMoonSign': return [a(`activityMoonSign${cap}`, { sign: lists.sign[Number(p.sign) - 1] ?? '' })]
      case 'activityYoga': return [a('activityYoga', { yoga: lists.yoga[Number(p.yoga) - 1] ?? '' })]
      case 'activityWant': return [a(`activityWant${cap}`, { planets: s('planets').split(',').map(graha).join(' / '), houses: s('houses'), found: planets('found') })]
      case 'activityVarga': return [a(`activityVarga${cap}`, { list: planets('list') })]
      case 'activityNakshatra': {
        const out = [a(`activityNakshatra${cap}`)]
        if (p.yoni) out.push(a('petYoniStar', { animal: t(`names.yoni.${s('yoni')}`) }))
        return out
      }
      case 'activityStrong': return [a(`activityStrong${cap}`, { planet: graha(s('planet')) })]
      case 'activityUttarayana': return [a(p.harishayana ? 'activityUttarayanaHari' : `activityUttarayana${cap}`)]
      case 'activityPlanet': return [a(`activityPlanet${cap}`, { planet: graha(s('planet')), house: s('house') })]
      case 'businessAvoid': return [a('businessAvoid', { list: s('list').split(',').map(k => t(`checks.a.what.${k}`)).join(', ') })]
      case 'servantLords': return [a(`servantLords${cap}`, { master: graha(s('master')), servant: graha(s('servant')) })]
      case 'servantYoni': return [a('servantYoni', { master: t(`names.yoni.${s('master')}`), servant: t(`names.yoni.${s('servant')}`), points: s('points') })]
      case 'rahuMukha': return [a('rahuMukha', { corner: t(`names.corner.${s('corner')}`) })]
      case 'vaarShoola': case 'nakShoola': case 'chandraNivasa': case 'lagnaNivasa': case 'parighaDanda':
      case 'sammukhaShukra': case 'yoginiNivasa': case 'kaalaPasha': case 'ayanaDirection':
      case 'nakShoolaMuhurta': case 'vaarShoolaHora':
        return [a(`${c.id}${cap}`, {
          planet: p.planet ? graha(s('planet')) : '',
          direction: dik('direction'),
          sign: lists.sign[Number(p.sign) - 1] ?? '',
          yogini: p.yogini ? dik('yogini') : '',
          side: p.side ? t(`names.cardinal.${s('side')}`) : '',
          nak: p.nak != null ? nakshatra(Number(p.nak)) : '',
        })]
      case 'doorNakAvoid': case 'doorMonth': case 'doorTithi': case 'doorDigdwara': case 'doorTithiClass': case 'praveshaSun':
        return [a(`${c.id}${cap}`, {
          door: card('door'),
          month: p.month != null ? lists.month[Number(p.month)] ?? s('month') : s('month'),
          house: s('house'),
        })]
      case 'lawsuitClass': return [a(`lawsuitClass${cap}`, { cls: t(`names.lawsuitClass.${s('cls')}`) })]
      case 'jeevaMrita': return [a(`jeevaMrita${cap}`, { moon: t(`names.rahuPaksha.${s('moon')}`), sun: t(`names.rahuPaksha.${s('sun')}`) })]
      case 'victoryYoga': return [a(p.count != null ? `victoryYoga${cap}` : 'victoryYogaInfo', { count: s('count') })]
      case 'ghaata': return [a(p.list ? 'ghaataAvoid' : 'ghaataGood', { list: s('list').split(',').filter(Boolean).map(k => t(`checks.a.what.${k}`)).join(', ') })]
      case 'praveshaJupiter': return [a('praveshaJupiter', { sign: lists.sign[Number(p.sign) - 1] ?? '' })]
      case 'doorByRashi': return [a(`doorByRashi${cap}`, {
        door: p.door ? card('door') : '',
        want: p.want ? t(`names.cardinal.${s('want')}`) : '',
        alt: p.alt ? t(`names.cardinal.${s('alt')}`) : '',
      })]
      case 'villageSector': return [a('villageSector', { list: s('list').split(',').map(sec => t(`names.villageSector.${sec}`)).join(', ') })]
      case 'villageSectorPick': return [a('villageSectorPick', { sector: t(`names.villageSector.${s('sector')}`) })]
      case 'pindaAssess': return [a(`pindaAssess${cap}`, { aaya: t(`names.aaya.${s('aaya')}`), nak: nakshatra(Number(p.nak)), age: s('age') })]
      case 'houseOwnerNak': return [a(p.why === 'same' ? 'houseOwnerNakSame' : p.why === 'before' ? 'houseOwnerNakBefore' : 'houseOwnerNakGood')]
      case 'constructionPlanetYoga': return [a(`constructionPlanetYoga${cap}`, { yoga: t(`names.constructionYoga.${s('yoga')}`) })]
      case 'journeyThird': return [a(`journeyThird${cap}`, { third: s('third'), period: t(`names.dayNight.${s('period')}`) })]
      case 'prasthanaNote': return [a('prasthanaNote', { direction: p.direction ? dik('direction') : t('controls.notSet') })]
      case 'wellDirs': return [a('wellDirs', { list: s('list').split(',').map(d => t(`names.dik.${d}`)).join(', ') })]
      case 'vamaSwami': return [a(`vamaSwami${cap}`, { list: planets('list') })]
      case 'houseLongevity': return [a(p.count != null ? `houseLongevity${cap}` : 'houseLongevityInfo', { count: s('count') })]
      case 'houseWealth': return [a(`houseWealth${cap}`)]
      case 'diseaseRecovery': {
        const kind = s('kind')
        if (kind === 'death') return [a('diseaseRecoveryDeath')]
        if (kind === 'delayed') return [a('diseaseRecoveryDelayed')]
        if (kind === 'days') return [a('diseaseRecoveryDays', { days: s('days') })]
        return [a('diseaseRecoveryUnknown')]
      }
      case 'treatyTaitila': return [a(`treatyTaitila${cap}`, { karana: t(`names.karana.${s('karana')}`) })]
      case 'coronationLagnaFromNatal': return [a(`coronationLagnaFromNatal${cap}`, {
        house: s('house'), sign: lists.sign[Number(p.sign) - 1] ?? '',
      })]
      case 'coronationStrong':
      case 'coronationNatalLagnaLord':
      case 'coronationMuhurtaLagnaLord':
      case 'coronationDashaLord':
        return [a(
          p.planet ? `${c.id}${cap}` : 'coronationDashaLordNone',
          { planet: p.planet ? graha(s('planet')) : '' },
        )]
      case 'digWellMoon': return [a(`digWellMoon${cap}`, { sign: lists.sign[Number(p.sign) - 1] ?? '' })]
      case 'meetVargottama': return [a(`meetVargottama${cap}`, {
        sign: lists.sign[Number(p.sign) - 1] ?? '',
        nav: lists.sign[Number(p.nav) - 1] ?? '',
      })]
      case 'beneficKarana': return [a(`beneficKarana${cap}`, { karana: t(`names.karana.${s('karana')}`) })]
      case 'mintingAvastha': return [a(p.list ? 'mintingAvasthaAvoid' : 'mintingAvasthaGood', { list: s('list') })]
      default: {
        const v = {
          list: planets('list'), houses: s('houses'), house: s('house'), count: s('count'), tara: s('tara'),
          year: s('year'), month: s('month'), direction: p.direction ? dik('direction') : '',
          nak: p.nak != null ? nakshatra(Number(p.nak)) : s('nak'), days: s('days'),
          planet: p.planet ? graha(s('planet')) : '', strength: s('strength'),
          karana: p.karana ? t(`names.karana.${s('karana')}`) : '',
          sign: p.sign != null ? lists.sign[Number(p.sign) - 1] ?? '' : '',
          nav: p.nav != null ? lists.sign[Number(p.nav) - 1] ?? '' : '',
        }
        return [t.has(`checks.a.${c.id}${cap}`) ? a(`${c.id}${cap}`, v) : a(c.id, v)]
      }
    }
  }, [t, lists, graha, nakshatra])

  /** Chapters 14–15: Ashtakavarga, opening dasha, Tajik, Abhijit. */
  const advancedCheck = useCallback((c: M1Check): string[] => {
    const p = c.params ?? {}
    const s = (k: string) => String(p[k] ?? '')
    // A weak point is sent as 'info' (it never moves the verdict) with weak = 1: keep its wording.
    const cap = p.weak ? 'Caution' : c.status.charAt(0).toUpperCase() + c.status.slice(1)
    const x = (key: string, v?: Record<string, string | number>) => t(`checks.adv.${key}`, v)
    const band = (k: string) => t(`names.savBand.${s(k)}`)
    const role = (k: string) => t(`names.bavRole.${s(k)}`)
    switch (c.id) {
      case 'muhurtaSavLagna':
        return [x(`muhurtaSavLagna${cap}`, { points: s('points'), band: band('band') })]
      case 'muhurtaSavHouse':
        return [x(`muhurtaSavHouse${cap}`, { house: s('house'), points: s('points'), band: band('band') })]
      case 'muhurtaSav11over10':
        return [x(`muhurtaSav11over10${cap}`, { tenth: s('tenth'), eleventh: s('eleventh') })]
      case 'muhurtaSavEighthStrongest':
        return [x('muhurtaSavEighthStrongest')]
      case 'muhurtaBav':
        return [x(`muhurtaBav${cap}`, { planet: graha(s('planet')), points: s('points'), role: role('role') })]
      case 'muhurtaMutualBindu': {
        const parts = s('list').split(',').filter(Boolean).map(k => t(`checks.adv.bindu.${k}`))
        return [x(parts.length ? `muhurtaMutualBindu${cap}` : 'muhurtaMutualBinduInfo', {
          lagnaLord: graha(s('lagnaLord')),
          karyeshaLord: graha(s('karyeshaLord')),
          list: parts.join('; '),
        })]
      }
      case 'natalStrongSavLagna':
        return [x(`natalStrongSavLagna${cap}`, {
          sign: lists.sign[Number(p.sign) - 1] ?? '',
          lagna: lists.sign[Number(p.lagna) - 1] ?? '',
        })]
      case 'openingDasha':
        return [x(Number(p.house) > 0 ? `openingDasha${cap}` : 'openingDashaUnknown', {
          role: t(`names.openingDasha.${s('role')}`),
          planet: graha(s('planet')),
          house: s('house'),
        })]
      case 'tajikIthashala':
        return [x(`tajikIthashala.${s('yoga')}`, {
          a: graha(s('a')),
          b: graha(s('b')),
        })]
      case 'abhijitMuhurta':
        return [x(`abhijitMuhurta${cap}`)]
      default:
        return [t.has(`checks.adv.${c.id}${cap}`) ? x(`${c.id}${cap}`) : x(c.id)]
    }
  }, [t, lists, graha])

  /** One sentence per check; `yoga` / `karana` names come from the analysis facts. */
  const check = useCallback((c: M1Check, ctx: { yoga: number; tz?: string }): string[] => {
    const p = c.params ?? {}
    const s = (k: string) => String(p[k] ?? '')
    if (c.group === 'transit' || c.group === 'samskara') return ch45Check(c)
    if (c.group === 'marriage') return marriageCheck(c)
    if (c.group === 'activity') return activityCheck(c)
    if (c.group === 'advanced') return advancedCheck(c)
    if (c.group === 'yogas' || c.group === 'general') {
      if (c.id === 'sankranti') {
        return [t('checks.sankranti', {
          kind: t(`names.sankranti.${s('kind')}`),
          sign: lists.sign[Number(p.sign) - 1] ?? '',
          time: clock(Number(p.time), ctx.tz ?? 'UTC'),
        })]
      }
      return yogaCheck(c)
    }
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
      case 'bhadra': return [
        t('checks.bhadra', { loka: t(`names.loka.${s('loka')}`) }),
        t(p.exempt ? 'checks.bhadraReligious' : 'checks.bhadraUses'),
      ]
      case 'ayana': {
        const out = [t('checks.ayana', { ayana: t(`names.ayana.${s('ayana')}`) })]
        if (p.exempt) out.push(t('checks.exempt'))
        return out
      }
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
  }, [t, lists, nature, graha, yogaCheck, ch45Check, marriageCheck, activityCheck, advancedCheck, clock])

  return { t, lang, tag, lists, nakshatra, graha, tithi, nature, clock, time, check, yoga28 }
}
