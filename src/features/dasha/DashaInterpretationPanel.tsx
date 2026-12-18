'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/dasha/DashaInterpretationPanel.tsx
//  Active Vimshottari MD/AD narrative + chart-conditioned flags
//  Helpers: dashaInterpShared, DashaInterpBits, DashaPlanetCard, DashaInterpBlocks.
// ─────────────────────────────────────────────────────────────
import { apiFetch } from '@/lib/query/api'
import { Link } from '@/i18n/navigation'
import React, { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { AlertTriangle, ChevronRight, Crown, Layers, Lock, Moon, ShieldAlert, Sparkles, Star, Tag } from 'lucide-react'
import type { DashaNode } from '@/types/astrology'
import { analyzeVimshottariPeriod } from '@/lib/engine/dasha/vimshottariAnalysis'
import { analyzeDashaGochar } from '@/lib/engine/dasha/vimshottariGochar'
import { buildUpcomingVimshottariTimeline } from '@/lib/engine/dasha/vimshottariTimeline'
import { buildVimshottariAntarInterpretation, buildVimshottariPratyantarInterpretation, durationMsToYears, formatVimshottariDurationYears, getVimshottariAntarHint, getVimshottariInterpretation, getVimshottariResultHierarchy } from '@/lib/engine/dasha/vimshottariInterpretations'
import { getVimshottariAntarScriptures, getVimshottariMahaScriptures, getVimshottariPratyantarScriptures } from '@/lib/engine/dasha/vimshottariScriptures'
import { computeDashaLordRemedies } from '@/lib/engine/planetaryRemedies'
import { localizeDashaLordRemedies } from '@/lib/engine/dasha/dashaRemedyText'
import type { TransitPosition } from '@/lib/engine/transits'
import { planMeetsUiGate } from '@/lib/ui/planGate'
import { cn } from '@/lib/ui/cn'
import { Button } from '@/components/ui/primitives/Button'
import { TattvaDashaOverlayStrip } from '@/features/dosha/TattvaPredictionPanel'
import { analyzeTattvaDashaOverlay } from '@/lib/engine/tattvaPrediction'
import styles from './DashaInterpretationPanel.module.css'
import { DASHA_EVENT_LABELS, TABS, toneClass, natureTone, insightTone, planetName, periodProgress, snapshotFacts } from './dashaInterpShared'
import type { Tone, TabId, VimshottariInterpretationPanelProps } from './dashaInterpShared'
import { Pill, Upsell, MixBar, ChainTile, DashaLifeBand } from './DashaInterpBits'
import { PlanetCard } from './DashaPlanetCard'
import { TimelineBlock, LifeAreaGrid, GocharBlock, DeliveryBlock, RemediesBlock } from './DashaInterpBlocks'
import { useTransitJsonQuery } from '@/lib/query/transit'

export type { VimshottariInterpretationPanelProps } from './dashaInterpShared'


/** @deprecated Prefer VimshottariInterpretationPanel — alias kept for clarity */
export function DashaInterpretationPanel(props: VimshottariInterpretationPanelProps) {
  return <VimshottariInterpretationPanel {...props} />
}

export function VimshottariInterpretationPanel({
  nodes,
  grahas,
  ascRashi,
  shadbala,
  ashtakavarga,
  navamshaGrahas,
  userPlan = 'free',
  chartId = null,
}: VimshottariInterpretationPanelProps) {
  const t = useTranslations('dashaPanel.vim')
  const { lang, hi } = useLang()
  const canExpandDetails = planMeetsUiGate(userPlan, 'gold')
  const canTagEvents = planMeetsUiGate(userPlan, 'platinum')
  const [eventLabel, setEventLabel] = useState<string>(DASHA_EVENT_LABELS[0][0])
  const [eventNote, setEventNote] = useState('')
  const [eventSaving, setEventSaving] = useState(false)
  const [eventMsg, setEventMsg] = useState<string | null>(null)
  const [tab, setTab] = useState<TabId>('reading')
  const [now] = useState(() => Date.now())

  const activePath = useMemo(() => {
    const path: DashaNode[] = []
    let current = nodes.find(n => n.isCurrent)
    while (current) {
      path.push(current)
      current = current.children.find(c => c.isCurrent)
    }
    return path
  }, [nodes])

  const analysis = useMemo(
    () => analyzeVimshottariPeriod({
      nodes,
      ascRashi,
      grahas,
      shadbala,
      ashtakavarga,
      navamshaGrahas,
      lang,
    }),
    [nodes, ascRashi, grahas, shadbala, ashtakavarga, navamshaGrahas, lang],
  )

  const tattvaOverlay = useMemo(
    () => analyzeTattvaDashaOverlay(grahas, nodes),
    [grahas, nodes],
  )
  const moonGuidance = tattvaOverlay?.predictMode === 'guidance'

  const timeline = useMemo(
    () => buildUpcomingVimshottariTimeline(nodes, Date.now(), 5, lang),
    [nodes, lang],
  )

  // Today's positions for the gochara overlay; on failure the overlay is simply empty.
  const [asOf] = useState(() => new Date().toISOString().slice(0, 10))
  const transitQuery = useTransitJsonQuery<{ currentPositions?: TransitPosition[] }>(
    '/api/transit',
    { ascRashi: String(ascRashi), months: '1', startDate: asOf },
  )
  const transitPositions = useMemo<TransitPosition[] | null>(() => {
    if (transitQuery.isError) return []
    if (!transitQuery.data) return null
    return Array.isArray(transitQuery.data.currentPositions) ? transitQuery.data.currentPositions : []
  }, [transitQuery.data, transitQuery.isError])

  const remedies = useMemo(
    () => localizeDashaLordRemedies(computeDashaLordRemedies(activePath.map(n => n.lord), grahas, shadbala), lang),
    [activePath, grahas, shadbala, lang],
  )

  const gochar = useMemo(() => {
    if (!transitPositions || activePath.length < 1) return null
    return analyzeDashaGochar({
      ascRashi,
      natalGrahas: grahas,
      mahaLord: activePath[0].lord,
      antarLord: activePath[1]?.lord ?? null,
      pratyaLord: activePath[2]?.lord ?? null,
      transitPositions,
      lang,
    })
  }, [transitPositions, activePath, ascRashi, grahas, lang])

  if (activePath.length < 1) return null

  const maha = getVimshottariInterpretation(activePath[0].lord, lang)
  if (!maha) return null

  const mahaNode = activePath[0]
  const antarNode = activePath[1] ?? null
  const pratyaNode = activePath[2] ?? null
  const antarHint = antarNode
    ? getVimshottariAntarHint(mahaNode.lord, antarNode.lord, lang)
    : null
  const antarYears = antarNode ? durationMsToYears(antarNode.durationMs) : 0
  const antar = antarNode
    ? buildVimshottariAntarInterpretation(mahaNode.lord, antarNode.lord, antarYears, lang)
    : null
  const antarDurationLabel = antarNode
    ? formatVimshottariDurationYears(antarYears, lang)
    : null
  const pratyaYears = pratyaNode ? durationMsToYears(pratyaNode.durationMs) : 0
  const pratya = antarNode && pratyaNode
    ? buildVimshottariPratyantarInterpretation(
      mahaNode.lord,
      antarNode.lord,
      pratyaNode.lord,
      pratyaYears,
      lang,
    )
    : null
  const pratyaDurationLabel = pratyaNode
    ? formatVimshottariDurationYears(pratyaYears, lang)
    : null
  const mahaScriptures = getVimshottariMahaScriptures(mahaNode.lord, lang)
  const antarScriptures = antarNode
    ? getVimshottariAntarScriptures(mahaNode.lord, antarNode.lord, lang)
    : []
  const pratyaScriptures = antarNode && pratyaNode
    ? getVimshottariPratyantarScriptures(mahaNode.lord, antarNode.lord, pratyaNode.lord, lang)
    : []

  const chainNodes = activePath.slice(0, 3)
  const heroTone: Tone = analysis ? insightTone(analysis.insight.toneLabel) : natureTone(maha.nature)
  const cautionFlags = analysis ? analysis.flags.filter(f => f.tone === 'caution').slice(0, 4) : []
  const signals = analysis
    ? [
      analysis.d9Note && { title: t('signals.navamsha'), text: analysis.d9Note, icon: Layers },
      analysis.charaKarakaNote && { title: t('signals.chara'), text: analysis.charaKarakaNote, icon: Crown },
      analysis.yogakarakaNote && { title: t('signals.yogakaraka'), text: analysis.yogakarakaNote, icon: Sparkles },
      analysis.lagnaSpecialNote && { title: t('signals.lagna'), text: analysis.lagnaSpecialNote, icon: Star },
    ].filter(Boolean) as { title: string; text: string; icon: React.ElementType }[]
    : []

  async function saveDashaEvent() {
    if (!chartId || !canTagEvents || eventSaving) return
    const text = eventNote.trim()
    if (!text) {
      setEventMsg(t('notes.empty'))
      return
    }
    setEventSaving(true)
    setEventMsg(null)
    const mahaLord = mahaNode.lord
    const antarLord = antarNode?.lord
    const periodStart = antarNode
      ? new Date(antarNode.start).toISOString()
      : new Date(mahaNode.start).toISOString()
    const periodEnd = antarNode
      ? new Date(antarNode.end).toISOString()
      : new Date(mahaNode.end).toISOString()
    const content = `[Dasha · ${mahaLord}${antarLord ? `/${antarLord}` : ''} · ${eventLabel}] ${text}`
    try {
      await apiFetch('/api/chart/notes', {
        method: 'POST',
        json: {
          chartId,
          content,
          dashaTag: {
            mahaLord,
            antarLord,
            periodStart,
            periodEnd,
            eventLabel,
          },
        },
      })
      setEventNote('')
      setEventMsg(t('notes.saved'))
    } catch {
      setEventMsg(t('notes.failed'))
    } finally {
      setEventSaving(false)
    }
  }

  const goldUpsell = t('upsell.tabs')
  const toneText = analysis ? analysis.insight.toneText ?? analysis.insight.toneLabel : ''

  return (
    <div className={styles.panel}>
      {/* ── Hero ── */}
      <section className={cn(styles.hero, toneClass(heroTone))} aria-label={t('hero.aria')}>
        <div className={styles.heroTop}>
          <span className={styles.eyebrow}>{t('hero.eyebrow')}</span>
          {analysis && <Pill tone={heroTone}>{toneText}</Pill>}
        </div>

        <div className={styles.chain} style={{ '--chain-cols': chainNodes.length } as React.CSSProperties}>
          {chainNodes.map((node, i) => (
            <ChainTile key={`${node.lord}-${i}`} node={node} index={i} now={now} />
          ))}
        </div>

        <DashaLifeBand nodes={nodes} mahaNode={mahaNode} now={now} />

        {analysis && (
          <div>
            <h2 className={styles.headline}>{analysis.insight.headline}</h2>
            {analysis.insight.bullets.length > 0 && (
              <ul className={styles.bullets}>
                {analysis.insight.bullets.map((b, i) => (
                  <li key={i} className={styles.bullet}>
                    <ChevronRight size={14} aria-hidden className={styles.bulletIcon} />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {analysis?.insight.watch && (
          <div className={cn(styles.callout, styles.toneCaution)}>
            <AlertTriangle size={15} aria-hidden className={styles.calloutIcon} />
            <span><strong>{t('hero.watch')}</strong>{analysis.insight.watch}</span>
          </div>
        )}

        {moonGuidance && (
          <div className={cn(styles.callout, styles.toneCaution)}>
            <Moon size={15} aria-hidden className={styles.calloutIcon} />
            <span>
              <strong>{t('hero.moonTitle')}</strong>
              {t('hero.moonText')}
              {tattvaOverlay?.remedies[0] ? ` ${tattvaOverlay.remedies[0].text}` : ''}
            </span>
          </div>
        )}

        {analysis && <MixBar analysis={analysis} />}

        {analysis && analysis.flags.length > 0 && (
          <div className={styles.flags}>
            {analysis.flags.map(f => (
              <Pill key={f.id} tone={f.tone} title={f.detail} className={styles.flag}>{f.label}</Pill>
            ))}
          </div>
        )}

        {cautionFlags.length > 0 && (
          <ul className={styles.bullets} style={{ marginTop: 0 }}>
            {cautionFlags.map(f => (
              <li key={`d-${f.id}`} className={cn(styles.bullet, styles.toneCaution)} style={{ fontSize: 'var(--text-xs)' }}>
                <ShieldAlert size={13} aria-hidden className={styles.bulletIcon} style={{ color: 'var(--tone)' }} />
                <span>{f.detail}</span>
              </li>
            ))}
          </ul>
        )}

        {signals.length > 0 && (
          <>
            <hr className={styles.divider} />
            <div className={styles.signals}>
              {signals.map(s => {
                const Icon = s.icon
                return (
                  <div key={s.title} className={styles.signal}>
                    <Icon size={14} aria-hidden className={styles.signalIcon} />
                    <div>
                      <span className={styles.signalTitle}>{s.title}</span>
                      {s.text}
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </section>

      <TattvaDashaOverlayStrip grahas={grahas} dashaNodes={nodes} />

      {/* ── Tabs ── */}
      <div className={styles.tabs} role="tablist" aria-label={t('tabsAria')}>
        {TABS.map(tb => {
          const Icon = tb.icon
          const locked = tb.gold && !canExpandDetails
          return (
            <button
              key={tb.id}
              type="button"
              role="tab"
              id={`dasha-tab-${tb.id}`}
              aria-selected={tab === tb.id}
              aria-controls={`dasha-panel-${tb.id}`}
              className={cn(styles.tab, tab === tb.id && styles.tabActive, locked && styles.tabLock)}
              onClick={() => setTab(tb.id)}
            >
              <Icon size={14} aria-hidden />
              {t(`tabs.${tb.id}`)}
              {locked && <Lock size={11} aria-hidden />}
            </button>
          )
        })}
      </div>

      <div
        className={styles.tabPanel}
        role="tabpanel"
        id={`dasha-panel-${tab}`}
        aria-labelledby={`dasha-tab-${tab}`}
      >
        {tab === 'reading' && (
          <>
            <PlanetCard
              data={maha}
              levelLabel={t('card.activeMaha')}
              scriptureLevel={t('levels.maha')}
              facts={snapshotFacts(analysis?.mahadasha ?? null, t, hi)}
              scriptures={mahaScriptures}
              progress={periodProgress(mahaNode, now)}
              defaultExpanded={canExpandDetails}
              canExpandDetails={canExpandDetails}
            />
            {antar && antarNode && (
              <PlanetCard
                data={antar}
                levelLabel={t('card.activeAntar')}
                scriptureLevel={t('levels.antar')}
                facts={snapshotFacts(analysis?.antardasha ?? null, t, hi)}
                antarHint={antarHint}
                durationLabel={antarDurationLabel}
                scriptures={antarScriptures}
                isAntar
                progress={periodProgress(antarNode, now)}
                defaultExpanded={canExpandDetails}
                canExpandDetails={canExpandDetails}
              />
            )}
            {pratya && pratyaNode && (
              <PlanetCard
                data={pratya}
                levelLabel={t('card.activePratya')}
                scriptureLevel={t('levels.pratya')}
                facts={snapshotFacts(analysis?.pratyantardasha ?? null, t, hi)}
                durationLabel={pratyaDurationLabel}
                scriptures={pratyaScriptures}
                isAntar
                progress={periodProgress(pratyaNode, now)}
                defaultExpanded={false}
                canExpandDetails={canExpandDetails}
              />
            )}
          </>
        )}

        {tab === 'remedies' && (
          <RemediesBlock remedies={remedies} canExpandDetails={canExpandDetails} />
        )}

        {tab !== 'reading' && tab !== 'remedies' && !canExpandDetails && <Upsell text={goldUpsell} />}

        {canExpandDetails && analysis && (
          <>
            {tab === 'areas' && (
              <LifeAreaGrid areas={analysis.lifeAreas.areas} headline={analysis.lifeAreas.headline} />
            )}
            {tab === 'timeline' && <TimelineBlock timeline={timeline} />}
            {tab === 'gochar' && <GocharBlock overlay={gochar} />}
            {tab === 'delivery' && <DeliveryBlock analysis={analysis} />}
          </>
        )}
      </div>

      {canTagEvents && (
        <div className={styles.section}>
          <div className={styles.eyebrow} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Tag size={12} aria-hidden /> {t('notes.title')}
          </div>
          {!chartId ? (
            <p className={styles.sectionLead}>
              {t('notes.saveFirst')}{' '}
              <Link href="/clients" className={styles.textLink}>{t('notes.crm')}</Link>.
            </p>
          ) : (
            <>
              <p className={styles.sectionLead}>
                {t('notes.logBefore')}{' '}
                <b>{planetName(mahaNode.lord, lang)}{antarNode ? ` / ${planetName(antarNode.lord, lang)}` : ''}</b> {t('notes.logAfter')}
              </p>
              <div className={styles.eventRow}>
                <select
                  value={eventLabel}
                  onChange={e => setEventLabel(e.target.value)}
                  className={styles.control}
                  aria-label={t('notes.typeAria')}
                >
                  {DASHA_EVENT_LABELS.map(([value, key]) => (
                    <option key={value} value={value}>{t(`events.${key}`)}</option>
                  ))}
                </select>
                <input
                  value={eventNote}
                  onChange={e => setEventNote(e.target.value)}
                  placeholder={t('notes.placeholder')}
                  maxLength={500}
                  className={cn(styles.control, styles.controlGrow)}
                  aria-label={t('notes.noteAria')}
                />
                <Button variant="secondary" size="sm" onClick={() => void saveDashaEvent()} disabled={eventSaving}>
                  {eventSaving ? t('notes.saving') : t('notes.save')}
                </Button>
              </div>
              {eventMsg && <div className={styles.note}>{eventMsg}</div>}
              <Link href="/clients" className={styles.textLink}>{t('notes.openCrm')}</Link>
            </>
          )}
        </div>
      )}

      <div className={styles.footer}>
        <p>{getVimshottariResultHierarchy(lang)}</p>
        <p>{t('footer')}</p>
      </div>
    </div>
  )
}
