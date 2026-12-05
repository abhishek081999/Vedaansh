'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/dosha/TattvaPredictionPanel.tsx
//  Tattva prediction — trikona map, Agni/Artha/Vayu/Moksha,
//  dasha Active/Reactive spice, Moon gate, remedies
//  Free overview · Gold+ full sections
// ─────────────────────────────────────────────────────────────

import { Link } from '@/i18n/navigation'
import React, { useMemo, useState } from 'react'
import {
  Droplets,
  Flame,
  Lock,
  Mountain,
  Sparkles,
  Wind,
} from 'lucide-react'
import type { ChartOutput, UserPlan } from '@/types/astrology'
import {
  analyzeTattvaDashaOverlay,
  analyzeTattvaPrediction,
  composeHouseRemedy,
  dashaEnergyLabel,
  tattvaToneColor,
  type HouseRemedyComposition,
  type PredictionTone,
  type TattvaId,
} from '@/lib/engine/tattvaPrediction'
import { planMeetsUiGate } from '@/lib/ui/planGate'
import { Button } from '@/components/ui/primitives/Button'
import { PanelShell } from '@/components/ui/patterns/PanelShell'
import { SegmentRing, VizCard } from '@/components/ui/viz'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { cn } from '@/lib/ui/cn'
import css from './TattvaPredictionPanel.module.css'

type SubTab = 'overview' | 'trikona' | 'dasha' | 'stability' | 'remedies'

const SUB_TABS: { id: SubTab; free?: boolean }[] = [
  { id: 'overview', free: true },
  { id: 'trikona' },
  { id: 'dasha' },
  { id: 'stability' },
  { id: 'remedies' },
]

const HOUSE_PICK = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const

function HouseRemedyCard({ pack }: { pack: HouseRemedyComposition }) {
  const t = useTranslations('chartTools.tattva')
  return (
    <Card title={t('packTitle', { h: pack.house, rashi: pack.rashiName, themes: pack.houseThemes })} tone={pack.tone}>
      <div className={css.pillRow}>
        <Pill gold>{t('lord', { name: pack.rashiLordName })}</Pill>
        {pack.karakaNames.map((n) => (
          <Pill key={n}>{t('karaka', { name: n })}</Pill>
        ))}
        {pack.secondaryKarakas.map((id) => (
          <Pill key={id}>+{id}</Pill>
        ))}
        {pack.moonBlocked && <Pill tone="rose">{t('moonBlocked')}</Pill>}
      </div>
      <div className={css.packMeta}>
        {t('priority', { reason: pack.priorityReason })}
        {pack.occupants.length > 0
          ? ` · ${t('occupants', { names: pack.occupants.map((o) => o.name).join(', ') })}`
          : ` · ${t('emptyHouse')}`}
      </div>
      <div className={css.strands}>
        <div><span className={css.strandLabel}>{t('strand.house')} </span>{pack.strands.house}</div>
        <div><span className={css.strandLabel}>{t('strand.karaka')} </span>{pack.strands.karaka}</div>
        <div><span className={css.strandLabel}>{t('strand.rashi')} </span>{pack.strands.rashi}</div>
      </div>
      <div className={css.synthesis}>
        {pack.synthesis}
      </div>
      {pack.tenthCareerNote && (
        <div className={css.careerNote}>
          {pack.tenthCareerNote}
        </div>
      )}
    </Card>
  )
}

const PILL_TONE = { rose: css.pillRose, gold: css.pillGoldText } as const

function Pill({
  children,
  color,
  tone,
  gold,
}: {
  children: React.ReactNode
  /** Engine-driven text colour (tattvaToneColor). */
  color?: string
  tone?: keyof typeof PILL_TONE
  gold?: boolean
}) {
  return (
    <span
      className={cn(css.pill, gold && css.pillGold, tone && PILL_TONE[tone])}
      style={color ? { color } : undefined}
    >
      {children}
    </span>
  )
}

const TATTVA_COLOR: Record<TattvaId, string> = {
  agni: 'var(--amber)',
  prithvi: 'var(--gold)',
  vayu: 'var(--accent)',
  jal: 'var(--teal)',
}

function TattvaIcon({ id }: { id: TattvaId }) {
  const props = { size: 14, 'aria-hidden': true as const }
  if (id === 'agni') return <Flame {...props} />
  if (id === 'prithvi') return <Mountain {...props} />
  if (id === 'vayu') return <Wind {...props} />
  return <Droplets {...props} />
}

function Card({
  title,
  tone,
  children,
}: {
  title: string
  tone?: PredictionTone
  children: React.ReactNode
}) {
  return (
    <div className={css.card}>
      <div className={css.cardTitle} style={tone ? { color: tattvaToneColor(tone) } : undefined}>
        {title}
      </div>
      <div className={css.body}>
        {children}
      </div>
    </div>
  )
}

export function TattvaPredictionPanel({
  chart,
  userPlan = 'free',
}: {
  chart: ChartOutput
  userPlan?: UserPlan
}) {
  const showFull = planMeetsUiGate(userPlan, 'gold')
  const t = useTranslations('chartTools.tattva')
  const { lang } = useLang()
  const [sub, setSub] = useState<SubTab>('overview')
  const [pickedHouse, setPickedHouse] = useState<number | null>(null)

  const data = useMemo(() => {
    const d10Grahas = chart.vargas?.D10
    const d10Asc = chart.vargaLagnas?.D10
    return analyzeTattvaPrediction({
      grahas: chart.grahas,
      ascRashi: chart.lagnas.ascRashi,
      dashaNodes: chart.dashas?.vimshottari,
      d10Grahas,
      d10Asc,
      lang,
    })
  }, [chart, lang])

  const customRemedy = useMemo(() => {
    if (!pickedHouse || !data) return null
    return composeHouseRemedy({
      house: pickedHouse,
      grahas: chart.grahas,
      ascRashi: chart.lagnas.ascRashi,
      ketuMahadasha: data.dashaFlavor.ketuMahadasha,
      priorityReason: t('manualPick', { h: pickedHouse }),
      lang,
    })
  }, [pickedHouse, data, chart.grahas, chart.lagnas.ascRashi, lang, t])

  if (!data) {
    return (
      <PanelShell
        title={t('title')}
        empty={{ title: t('unavailable'), description: t('unavailableHint') }}
      >
        {null}
      </PanelShell>
    )
  }

  const select = (id: SubTab) => {
    if (!showFull && id !== 'overview') return
    setSub(id)
  }

  const maha = data.dashaFlavor.levels.find((l) => l.level === 'maha')
  const antar = data.dashaFlavor.levels.find((l) => l.level === 'antar')

  return (
    <div className={css.root}>
      {!showFull && (
        <div className={css.banner}>
          <div className={css.bannerText}>
            <Lock size={14} aria-hidden className={css.bannerIcon} />
            {t('freePreview')}
          </div>
          <Link href="/pricing" className={css.plansLink}>
            <Button variant="primary" size="sm">{t('viewPlans')}</Button>
          </Link>
        </div>
      )}

      <div className={css.badges}>
        <Pill gold>
          <span className={css.pillInner}>
            <Sparkles size={12} aria-hidden />
            {data.trikonas.find((tk) => tk.id === data.dominantTrikona)?.label ?? t('tattva')}
          </span>
        </Pill>
        <Pill color={tattvaToneColor(data.agni.tone)}>{data.agni.label}</Pill>
        {data.predictMode === 'guidance' && (
          <Pill tone="rose">{t('guidanceMode')}</Pill>
        )}
        {maha?.energy && (
          <Pill tone="gold">
            {t('mdEnergy', { lord: maha.lordName, energy: dashaEnergyLabel(maha.energy, lang) })}
          </Pill>
        )}
        {data.network.rahuInAirTrikona && <Pill>{t('rahuAir')}</Pill>}
      </div>

      <VizCard
        title={t('balanceTitle')}
        caption={t('balanceCaption')}
        legend={data.trikonas.map((tk) => ({ label: `${tk.label} · ${tk.planetCount}`, color: TATTVA_COLOR[tk.tattva] }))}
      >
        <SegmentRing
          segments={data.trikonas.map((tk) => ({
            label: tk.sanskrit,
            value: tk.planetCount,
            max: Math.max(tk.planetCount, 0.4),
            color: TATTVA_COLOR[tk.tattva],
            active: tk.id === data.dominantTrikona,
            title: t('segmentTitle', { label: tk.label, n: tk.planetCount, houses: tk.houses.join('-') }),
          }))}
          size={190}
          thickness={24}
          centerValue={data.trikonas.find((tk) => tk.id === data.dominantTrikona)?.sanskrit ?? ''}
          centerLabel={t('dominantLower')}
          ariaLabel={t('ringAria')}
        />
      </VizCard>

      <div className={css.subTabs}>
        {SUB_TABS.map((tk) => {
          const locked = !showFull && !tk.free
          const active = sub === tk.id
          return (
            <button
              key={tk.id}
              type="button"
              onClick={() => select(tk.id)}
              disabled={locked}
              className={cn(css.subTab, active && css.active, locked && css.locked)}
            >
              {locked ? <Lock size={10} className={css.lockIcon} /> : null}
              {t(`tabs.${tk.id}`)}
            </button>
          )
        })}
      </div>

      {sub === 'overview' && (
        <div className={css.stack}>
          <Card title={t('howToRead')} tone="mixed">
            {data.educationalNote}
          </Card>
          {data.predictMode === 'guidance' && (
            <Card title={t('moonGate')} tone="caution">
              {data.predictModeNote}
            </Card>
          )}
          <Card title={data.agni.label} tone={data.agni.tone}>
            {data.agni.detail}
          </Card>
          <Card title={data.network.headline} tone={data.network.tone}>
            {data.network.detail}
          </Card>
          {showFull && (
            <>
              <Card title={data.moksha.headline} tone={data.moksha.tone}>
                {data.moksha.detail}
              </Card>
              <div className={css.moneyGrid}>
                {data.money.map((m) => (
                  <div
                    key={m.mode}
                    className={cn(css.money, m.dominant && css.dominant)}
                  >
                    <div className={cn('label-caps', css.capsSmall)}>
                      {m.label}{m.dominant ? ` · ${t('lead')}` : ''}
                    </div>
                    <div className={css.moneyDetail}>
                      {t('planets', { n: m.planetCount })} · {m.detail}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {sub === 'trikona' && showFull && (
        <div className={css.stack}>
          {data.trikonas.map((tk) => (
            <div
              key={tk.id}
              className={cn(css.trikona, tk.id === data.dominantTrikona && css.dominant)}
            >
              <div className={css.trikonaHead}>
                <TattvaIcon id={tk.tattva} />
                <span className={css.trikonaLabel}>{tk.label}</span>
                <Pill>{t('planets', { n: tk.planetCount })}</Pill>
                {tk.id === data.dominantTrikona && <Pill gold>{t('dominant')}</Pill>}
              </div>
              <div className={css.body}>
                {tk.headline}
              </div>
              <div className={css.detail}>
                {tk.detail}
              </div>
              {tk.occupants.length > 0 && (
                <div className={css.occupants}>
                  {tk.occupants.map((o) => (
                    <Pill key={`${o.id}-${o.house}`}>
                      {o.name} · {t('h', { n: o.house })} · {o.rashiName}
                    </Pill>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {sub === 'dasha' && showFull && (
        <div className={css.stack}>
          <Card title={t('activeVsReactive')} tone="mixed">
            {data.dashaFlavor.spiceNote}
          </Card>
          {data.dashaFlavor.levels.length === 0 && (
            <Card title={t('noPath')} tone="mixed">
              {t('noPathHint')}
            </Card>
          )}
          {data.dashaFlavor.levels.map((lv) => (
            <Card
              key={lv.level}
              title={lv.rashiName
                ? t('levelIn', { level: t(lv.level), lord: lv.lordName, rashi: lv.rashiName })
                : t('levelOnly', { level: t(lv.level), lord: lv.lordName })}
              tone={lv.energy === 'active' ? 'supportive' : lv.energy === 'reactive' ? 'caution' : 'mixed'}
            >
              {lv.energy && (
                <div className={css.mb6}>
                  <Pill gold>{dashaEnergyLabel(lv.energy, lang)}</Pill>
                </div>
              )}
              {lv.note}
            </Card>
          ))}
          {data.predictMode === 'guidance' && (
            <Card title={t('predictionMode')} tone="caution">
              {data.predictModeNote}
            </Card>
          )}
        </div>
      )}

      {sub === 'stability' && showFull && (
        <div className={css.stack}>
          <Card title={data.lifeStability.headline} tone="mixed">
            {t('stabilityIntro')}
          </Card>
          <Card title={t('d1Title')} tone="supportive">
            {t('modalityCounts', { movable: data.lifeStability.d1.movable, fixed: data.lifeStability.d1.fixed, dual: data.lifeStability.d1.dual })}
            <div className={css.mt6}>{data.lifeStability.d1.note}</div>
          </Card>
          {data.lifeStability.d10 ? (
            <Card title={t('d10Title')} tone="supportive">
              {t('modalityCounts', { movable: data.lifeStability.d10.movable, fixed: data.lifeStability.d10.fixed, dual: data.lifeStability.d10.dual })}
              <div className={css.mt6}>{data.lifeStability.d10.note}</div>
            </Card>
          ) : (
            <Card title={t('noD10')} tone="mixed">
              {t('noD10Hint')}
            </Card>
          )}
        </div>
      )}

      {sub === 'remedies' && showFull && (
        <div className={css.stack}>
          {data.remedies.map((r) => (
            <Card key={r.id} title={r.title} tone={r.tone}>
              {r.text}
              {r.blockedByKetu && (
                <div className={css.blocked}>
                  {t('blocked')}
                </div>
              )}
            </Card>
          ))}

          <div className={cn('label-caps', css.composerLabel)}>
            {t('composer')}
          </div>
          <div className={css.hint}>
            {t('composerHint')}
          </div>
          <div className={css.housePicks}>
            {HOUSE_PICK.map((h) => {
              const active = pickedHouse === h
              const auto = data.houseRemedies.some((p) => p.house === h)
              return (
                <button
                  key={h}
                  type="button"
                  onClick={() => setPickedHouse(h)}
                  className={cn(css.house, auto && css.auto, active && css.active)}
                >
                  {t('h', { n: h })}
                </button>
              )
            })}
          </div>

          {customRemedy && <HouseRemedyCard pack={customRemedy} />}

          {!customRemedy &&
            data.houseRemedies.map((pack) => (
              <HouseRemedyCard key={pack.house} pack={pack} />
            ))}

          {(maha || antar) && (
            <div className={css.path}>
              {t('currentPath')}{' '}
              {maha ? t('mdShort', { lord: maha.lordName }) : '—'}
              {antar ? ` → ${t('adShort', { lord: antar.lordName })}` : ''}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/** Compact strip for Dasha Interpretation panel */
export function TattvaDashaOverlayStrip({
  grahas,
  dashaNodes,
}: {
  grahas: ChartOutput['grahas']
  dashaNodes?: import('@/types/astrology').DashaNode[]
}) {
  const t = useTranslations('chartTools.tattva')
  const { lang } = useLang()
  const compact = useMemo(
    () => analyzeTattvaDashaOverlay(grahas, dashaNodes, new Date(), lang),
    [grahas, dashaNodes, lang],
  )

  if (!compact) return null
  const maha = compact.dashaFlavor.levels.find((l) => l.level === 'maha')
  const antar = compact.dashaFlavor.levels.find((l) => l.level === 'antar')

  return (
    <div className={cn(css.strip, compact.predictMode === 'guidance' && css.guidance)}>
      <div className={css.stripHead}>
        <div className={cn('label-caps', css.capsSmall)}>{t('stripTitle')}</div>
        {maha?.energy && (
          <Pill gold>
            {t('mdEnergy', { lord: maha.lordName, energy: dashaEnergyLabel(maha.energy, lang) })}
          </Pill>
        )}
        {antar?.energy && (
          <Pill>
            {t('adEnergy', { lord: antar.lordName, energy: dashaEnergyLabel(antar.energy, lang) })}
          </Pill>
        )}
        {compact.predictMode === 'guidance' && (
          <Pill tone="rose">{t('softPredictions')}</Pill>
        )}
      </div>
      <div className={css.stripNote}>
        {compact.predictMode === 'guidance'
          ? compact.predictModeNote
          : compact.dashaFlavor.spiceNote}
      </div>
    </div>
  )
}
