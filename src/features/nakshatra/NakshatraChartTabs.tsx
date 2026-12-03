'use client'
// Nakshatra chart tabs: planet placements, compatibility and remedies.
import { useState, useMemo } from 'react'
import { useTranslations } from 'next-intl'
import { Gem, Heart, Leaf, Sparkles, Sun, Trophy, TrendingDown, type LucideIcon } from 'lucide-react'
import { YogiStarsCard } from '@/features/nakshatra/NakshatraExtrasTab'
import { nadiCompatibility, roleNature } from '@/lib/engine/nakshatraSystem'
import { getNakCompatibility, TARA_QUALITIES, TARA_NAMES } from '@/lib/engine/nakshatraAdvanced'
import { getRelationshipNavtara } from '@/lib/engine/navtaraPrediction'
import { getNakshatraRemedies } from '@/lib/engine/nakshatraRemedies'
import { NAKSHATRA_NAMES as NAK_NAMES, GRAHA_NAMES } from '@/types/astrology'
import type { ChartOutput, GrahaId } from '@/types/astrology'
import { PlanetDetailCard } from '@/features/planets/PlanetDetailCard'
import { cn } from '@/lib/ui/cn'
import { useLang } from '@/i18n/useLang'
import { termHi } from '@/i18n/jyotish'
import styles from './NakshatraPanel.module.css'
import { ganaClass, inkClass, scoreTone, heatTone } from './nakshatraShared'
import type { Placement } from './nakshatraShared'

export function PlanetTab({ positions, chart, moonNakIdx }: { positions: Placement[]; chart: ChartOutput; moonNakIdx: number }) {
  const t = useTranslations('nakshatra.planet')
  const { hi } = useLang()
  const nm = (en: string) => (hi ? termHi(en) : en)
  const { shadbala } = chart
  const mergedPlanets = useMemo(() => {
    return positions.map(p => {
      const full = chart.grahas.find(g => g.id === p.grahaId)
      const shad = shadbala?.planets[p.grahaId as GrahaId]
      return { ...p, ...full, shadbala: shad }
    })
  }, [positions, chart.grahas, shadbala])
  const headers = ['planet', 'nakshatra', 'pada', 'lord', 'navtara', 'gana'] as const
  const moonName = nm(NAK_NAMES[moonNakIdx])

  return (
    <div className={styles.stack}>
      <YogiStarsCard chart={chart} />
      {shadbala && (
        <>
          <div className={styles.strengthGrid}>
            <div className={cn(styles.strengthCard, styles.strengthTeal)}>
              <div className={styles.strengthIcon}><Trophy size={16} aria-hidden /></div>
              <div>
                <div className={styles.strengthLabel}>{t('strongest')}</div>
                <div className={styles.strengthValue}>
                  {t('rupas', {
                    name: nm(GRAHA_NAMES[shadbala.strongest as GrahaId]),
                    value: shadbala.planets[shadbala.strongest]?.total.toFixed(1) ?? '0',
                  })}
                </div>
              </div>
            </div>
            <div className={cn(styles.strengthCard, styles.strengthRose)}>
              <div className={styles.strengthIcon}><TrendingDown size={16} aria-hidden /></div>
              <div>
                <div className={styles.strengthLabel}>{t('weakest')}</div>
                <div className={styles.strengthValue}>
                  {t('rupas', {
                    name: nm(GRAHA_NAMES[shadbala.weakest as GrahaId]),
                    value: shadbala.planets[shadbala.weakest]?.total.toFixed(1) ?? '0',
                  })}
                </div>
              </div>
            </div>
          </div>
          <div className={styles.profileLine}>
            {t.rich('profileLine', {
              profile: shadbala.generatedProfile ?? t('balanced'),
              ratio: (shadbala.averageRatio ?? 0).toFixed(2),
              b: (c) => <b>{c}</b>,
              gold: (c) => <span className={styles.emGold}>{c}</span>,
            })}
          </div>
        </>
      )}

      <p className={styles.lead}>{t('lead', { name: moonName })}</p>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              {headers.map(c => <th key={c}>{t(`headers.${c}`)}</th>)}
            </tr>
          </thead>
          <tbody>
            {positions.map(p => {
              const taraIdx = (p.nakshatraIndex - moonNakIdx + 27) % 9
              const taraName = TARA_NAMES[taraIdx]
              const q = TARA_QUALITIES[taraName].quality
              return (
                <tr key={p.grahaId}>
                  <td>
                    <div className={styles.planetCell}>
                      <span className={styles.glyph}>{p.grahaId}</span>
                      {p.grahaId === 'As' ? t('lagna') : nm(p.grahaName)}
                    </div>
                  </td>
                  <td>{nm(p.nakshatraName)}</td>
                  <td>{p.pada}</td>
                  <td className={styles.lordCell}>{p.lord ? nm(GRAHA_NAMES[p.lord]) : '—'}</td>
                  <td className={inkClass(q)}>{nm(taraName)}</td>
                  <td className={ganaClass(p.gana)}>{nm(p.gana)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div>
        <div className={styles.sectionHead}>
          <h3 className={styles.sectionTitle}>{t('notes')}</h3>
          <div className={styles.sectionRule} />
        </div>
        <div className={styles.planetGrid}>
          {mergedPlanets.map(p => (
            <PlanetDetailCard key={p.grahaId} p={p} moonNakIdx={moonNakIdx} ascRashi={chart.lagnas.ascRashi} planetCodes />
          ))}
        </div>
      </div>
    </div>
  )
}

export function CompatTab({ birthNakIdx }: { birthNakIdx: number }) {
  const t = useTranslations('nakshatra.compat')
  const { hi, lang } = useLang()
  const nm = (en: string) => (hi ? termHi(en) : en)
  const [cmp, setCmp] = useState(0)
  const compat = useMemo(() => getNakCompatibility(birthNakIdx, cmp, lang), [birthNakIdx, cmp, lang])
  const relation = useMemo(() => getRelationshipNavtara(birthNakIdx, cmp, 'You', 'Other', lang), [birthNakIdx, cmp, lang])
  const nadi = useMemo(() => nadiCompatibility(birthNakIdx, cmp), [birthNakIdx, cmp])
  const tRole = useTranslations('nakshatra.advanced.special')
  const miniGrid = useMemo(() => NAK_NAMES.map((_, i) => ({ idx: i, ...getNakCompatibility(birthNakIdx, i, lang) })), [birthNakIdx, lang])
  const tone = scoreTone(compat.score)

  return (
    <div className={styles.stack}>
      <div className={styles.pairRow}>
        <div className={styles.pairCard}>
          <div className={styles.pairLabel}>{t('birthStar')}</div>
          <div className={styles.pairValue}>{nm(NAK_NAMES[birthNakIdx])}</div>
        </div>
        <div className={styles.pairArrow} aria-hidden>↔</div>
        <select className={cn(styles.select, styles.pairSelect)} value={cmp} onChange={e => setCmp(Number(e.target.value))} aria-label={t('compareAria')}>
          {NAK_NAMES.map((n, i) => <option key={n} value={i}>{nm(n)}</option>)}
        </select>
      </div>

      <div className={cn(styles.relationCard, relation.mutualHard && styles.relationHard)}>
        <div className={styles.relationTitle}>{t('relationTitle')}</div>
        <div>
          {t('youToOther')}<strong className={relation.aToB.profile.isHard ? styles.emRose : styles.emTeal}>{nm(relation.aToB.tara)}</strong>
          {' · '}
          {t('otherToYou')}<strong className={relation.bToA.profile.isHard ? styles.emRose : styles.emTeal}>{nm(relation.bToA.tara)}</strong>
        </div>
        <div className={styles.relationAdvice}>{relation.advice}</div>
      </div>

      <div className={styles.relationCard}>
        <div className={styles.relationTitle}>{t('nadiTitle')}</div>
        {([
          ['theirForMe', nadi.theirStarForMe],
          ['mineForThem', nadi.myStarForThem],
        ] as const).map(([key, fix]) => (
          <div key={key} className={styles.relationAdvice}>
            {t(`nadi.${key}`, { count: fix.count, tara: nm(fix.tara) })}{' '}
            {fix.role ? (
              <strong className={roleNature(fix.role) === 'benefic' ? styles.emTeal : roleNature(fix.role) === 'malefic' ? styles.emRose : styles.emGold}>
                {tRole(`stars.${fix.role}.name`)}
              </strong>
            ) : null}
            {fix.role ? ` — ${t(`nadiRole.${fix.role}`)}` : ` ${t('nadi.noRole')}`}
          </div>
        ))}
      </div>

      <div className={styles.scoreCard}>
        <div className={cn(styles.scoreNum, tone)}>{compat.score}%</div>
        <div className={cn(styles.scoreLabel, tone)}>{compat.summary}</div>
        <div className={styles.scoreTrack}>
          <div className={cn(styles.scoreFill, tone === styles.toneBad ? styles.fillRose : tone === styles.toneMid ? styles.fillAmber : styles.fillTeal)} style={{ width: `${compat.score}%` }} />
        </div>
        <div className={styles.factorGrid}>
          <Factor label={t('factors.tarabala')} score={compat.taraScore} max={3} extra={nm(compat.taraName)} fill={styles.fillGold} ink={styles.emGold} />
          <Factor label={t('factors.gana')} score={compat.ganaScore} max={3} extra={compat.ganaMatch ? t('match') : t('mismatch')} fill={styles.fillTeal} ink={styles.emTeal} />
          <Factor
            label={t('factors.nadi')}
            score={compat.nadiScore}
            max={8}
            extra={compat.nadiMatch ? t('sameNadi') : t('different')}
            fill={compat.nadiMatch ? styles.fillRose : styles.fillTeal}
            ink={compat.nadiMatch ? styles.emRose : styles.emTeal}
          />
          <Factor label={t('factors.yoni')} score={compat.yoniScore} max={4} extra="" fill={styles.fillAmber} ink={styles.toneMid} />
        </div>
      </div>

      <div>
        <div className={styles.sectionHead}>
          <h3 className={styles.sectionTitle}>{t('all27')}</h3>
          <div className={styles.sectionRule} />
        </div>
        <div className={styles.heatGrid}>
          {miniGrid.map(n => (
            <button
              key={n.idx}
              type="button"
              className={cn(styles.heatCell, heatTone(n.score), n.idx === cmp && styles.heatCellActive)}
              title={`${nm(NAK_NAMES[n.idx])}: ${n.score}%`}
              onClick={() => setCmp(n.idx)}
            >
              {n.score}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export function Factor({
  label, score, max, extra, fill, ink,
}: {
  label: string
  score: number
  max: number
  extra: string
  fill: string
  ink: string
}) {
  return (
    <div className={styles.factor}>
      <div className={styles.factorLabel}>{label}</div>
      <div className={styles.factorTop}>
        <span className={cn(styles.factorScore, ink)}>{score}/{max}</span>
        <span className={styles.factorExtra}>{extra}</span>
      </div>
      <div className={styles.factorTrack}>
        <div className={cn(styles.factorFill, fill)} style={{ width: `${(score / max) * 100}%` }} />
      </div>
    </div>
  )
}

export function RemediesTab({ nakIdx }: { nakIdx: number }) {
  const t = useTranslations('nakshatra.remedies')
  const { lang, hi } = useLang()
  const starName = hi ? termHi(NAK_NAMES[nakIdx]) : NAK_NAMES[nakIdx]
  const remedy = getNakshatraRemedies(nakIdx, lang)
  if (!remedy) {
    return <p className={styles.lead}>{t('unavailable')}</p>
  }
  const sections: { titleKey: string; Icon: LucideIcon; items: { labelKey: string; value: string }[] }[] = [
    { titleKey: 'mantra', Icon: Sparkles, items: [{ labelKey: 'mantra', value: remedy.mantra }, { labelKey: 'beej', value: remedy.beej }] },
    { titleKey: 'gemMetal', Icon: Gem, items: [{ labelKey: 'gemstone', value: remedy.gemstone }, { labelKey: 'metal', value: remedy.metal }, { labelKey: 'color', value: remedy.color }] },
    { titleKey: 'offerings', Icon: Leaf, items: [{ labelKey: 'flower', value: remedy.flower }, { labelKey: 'tree', value: remedy.tree }] },
    { titleKey: 'worship', Icon: Sun, items: [{ labelKey: 'deity', value: remedy.deity }, { labelKey: 'upasana', value: remedy.upasana }, { labelKey: 'fasting', value: remedy.fasting }] },
    { titleKey: 'service', Icon: Heart, items: [{ labelKey: 'charity', value: remedy.charity }, { labelKey: 'health', value: remedy.dosha }] },
  ]
  return (
    <div className={styles.stack}>
      <p className={styles.lead}>
        {t.rich('lead', {
          name: starName,
          gold: (c) => <strong className={styles.emGold}>{c}</strong>,
        })}
      </p>
      <div className={styles.remedyGrid}>
        {sections.map(s => (
          <div key={s.titleKey} className={styles.remedyCard}>
            <div className={styles.remedyHead}>
              <s.Icon size={14} aria-hidden />
              {t(`sections.${s.titleKey}`)}
            </div>
            {s.items.map(({ labelKey, value }) => (
              <div key={labelKey} className={styles.remedyRow}>
                <span className={styles.remedyKey}>{t(`fields.${labelKey}`)}</span>
                <span className={styles.remedyVal}>{value}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
