'use client'
// src/features/prashna/PrashnaM2.tsx — Prashna M2: classical readings (Krishneeyam, Vedic, KP, Satpanchasika).
// State: usePrashnaM2. Regions: PrashnaM2Controls, PrashnaM2ChartColumn, PrashnaM2KrishneeyamReading.
import { Link } from '@/i18n/navigation'
import { Check, MessageCircleQuestion, X } from 'lucide-react'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'
import { VEDIC_TOPICS } from '@/lib/engine/vedicPrashna'
import { SatpanchasikaPanel } from '@/features/prashna/SatpanchasikaPanel'
import { VedicPrashnaPanel } from '@/features/prashna/VedicPrashnaPanel'
import { SatpanchasikaReference } from '@/features/prashna/SatpanchasikaReference'
import { PrashnaHouseReference } from '@/features/prashna/PrashnaHouseReference'
import { CATEGORY_ICONS } from './prashnaM2Shared'
import { usePrashnaM2 } from './usePrashnaM2'
import { PrashnaM2Controls } from './PrashnaM2Controls'
import { PrashnaM2ChartColumn } from './PrashnaM2ChartColumn'
import { PrashnaM2KrishneeyamReading } from './PrashnaM2KrishneeyamReading'
import { cn } from '@/lib/ui/cn'
import css from './PrashnaM2.module.css'

export function PrashnaM2() {
  const s = usePrashnaM2()
  const { t, lang, u, boldTag, now, frozen, elapsed, chart, loading, style, mounted, isMobile, mode, modeLocked, vedicTopic, questionText, showHistory, setShowHistory, history, setHistory, satResult, satpanchasikaReading, vedicResult, vedicReading, stability, setHistoryOutcome, marked, hits, rulingPlanets, formatElapsed } = s


  return (
    <div className={cn(css.root, isMobile && css.mobile)}>

      {/* Header */}
      <header className={css.header}>
        <div className={css.brand}>
          <Link href="/" className={css.homeLink}></Link>
          <div>
            <div className={css.titleRow}>
              <h1 className={css.title}>{t('page.title')}</h1>
              <span className={css.badge}>
                {t(`page.badge.${mode}`)}
              </span>
            </div>
            <p className={css.subtitle}>
              {t(`page.subtitle.${mode}`)}
            </p>
          </div>
        </div>
        <div className={css.headerActions}>
          {mounted && <div className={css.clock}>
            <span className={cn(css.clockTime, frozen && css.frozen)}>{now.toLocaleTimeString()}</span>
            <span className={css.clockNote}>
              {frozen ? u('sinceBadge', { elapsed: formatElapsed(elapsed) }) : u('liveBadge')}
            </span>
          </div>}
          <button onClick={() => setShowHistory(h => !h)} title={t('page.historyTitle')}
            className={cn(css.iconBtn, showHistory && css.iconBtnOn)}>
            {history.length}
          </button>
          {frozen && chart && <button onClick={() => window.print()} title={t('page.printTitle')}
            className={css.iconBtn}>
            
          </button>}
        </div>
      </header>

      <main className={css.main}>

        {/* ── Input Panel ──────────────────────────────────────────────────────── */}
        <PrashnaM2Controls s={s} />

        {/* ── History Panel ────────────────────────────────────────────────────── */}
        {showHistory && (
          <div className={cn('card', css.historyCard)}>
            <div className={css.historyHead}>
              <div>
                <h3 className={css.historyTitle}>{u('historyHead', { n: history.length })}</h3>
                <p className={css.historyLog}>
                  {marked.length ? u('historyLog', { hits, misses: marked.length - hits, total: marked.length }) : u('historyHint')}
                </p>
              </div>
              <button onClick={() => { if (confirm(u('clearConfirm'))) { setHistory([]); localStorage.removeItem('prashna_history') } }}
                className={css.clearBtn}>
                {u('clearAll')}
              </button>
            </div>
            {history.length === 0 ? (
              <p className={css.historyEmpty}>{t('page.historyEmpty')}</p>
            ) : (
              <div className={css.historyList}>
                {history.map(h => {
                  const verdictTone = h.verdict === 'YES' ? css.verdictYes : h.verdict === 'NO' ? css.verdictNo : undefined
                  return (
                    <div key={h.id} className={css.historyRow}>
                      <span className={cn(css.verdict, verdictTone)}>{h.verdict}<br/><span className={css.confidence}>{h.confidence}%</span></span>
                      <div className={css.historyBody}>
                        <div className={css.historyQuestion}>{h.question || u('noQuestion')}</div>
                        <div className={css.historyMeta}>{h.system ?? `${CATEGORY_ICONS[h.category]} ${t(`category.${h.category}`)}`} · {h.location} · {new Date(h.ts).toLocaleString(lang === 'hi' ? 'hi-IN' : undefined)}</div>
                      </div>
                      <div className={css.outcomes}>
                        <button type="button" aria-pressed={h.outcome === 'hit'} aria-label={u('cameTrue')} title={u('cameTrue')} onClick={() => setHistoryOutcome(h.id, 'hit')}
                          className={cn(css.outcomeBtn, h.outcome === 'hit' && css.outcomeHit)}>
                          <Check size={13} aria-hidden />
                        </button>
                        <button type="button" aria-pressed={h.outcome === 'miss'} aria-label={u('notTrue')} title={u('notTrue')} onClick={() => setHistoryOutcome(h.id, 'miss')}
                          className={cn(css.outcomeBtn, h.outcome === 'miss' && css.outcomeMiss)}>
                          <X size={13} aria-hidden />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* ── Await state ──────────────────────────────────────────────────────── */}
        {!frozen && !loading && !modeLocked && (
          <div className={css.await}>
            <div className={css.awaitIcon}><MessageCircleQuestion size={36} strokeWidth={1.5} color="var(--text-gold)" aria-hidden /></div>
            <div className={css.awaitText}>
              <h2 className={css.awaitTitle}>{t('page.awaiting')}</h2>
              <p className={css.awaitBody}>
                {u('clearMind')}<br />
                {mode === 'krishneeyam' && u('awaitKrish')}
                {mode === 'satpanchasika' && u('awaitSat')}
                {u.rich('whenReady', boldTag)}
              </p>
            </div>
            <div className={css.steps}>
              {(u.raw(mode === 'satpanchasika' ? 'stepsSat' : 'stepsKrish') as string[]).map((step, i) => (
                <div key={i} className={css.step}>
                  <span className={css.stepNum}>{i + 1}</span>
                  {step}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Loading ───────────────────────────────────────────────────────────── */}
        {loading && (
          <div className={css.loading}>
            <VedaanshLoader size={48} message={u('consulting')} />
            <p className={css.loadingText}>
              {u('casting', { what: mode === 'satpanchasika' ? u('castSat') : u('castKrish') })}
            </p>
          </div>
        )}

        {/* ── Results ──────────────────────────────────────────────────────────── */}
        {frozen && chart && !loading && (
          <div className={css.results}>

            {/* ═══ LEFT: Chart Column ══════════════════════════════════════════ */}
            <PrashnaM2ChartColumn s={s} chart={chart} />

            {/* ═══ RIGHT: Full Analysis Panel ══════════════════════════════════ */}
            <div className={css.analysis}>

              {/* ── Krishneeyam Oracle ──────────────────────────────────────── */}
              <PrashnaM2KrishneeyamReading s={s} chart={chart} />

              {/* ── Satpanchasika rule engine ───────────────────────────────── */}
              {mode === 'satpanchasika' && satpanchasikaReading && (
                <SatpanchasikaPanel reading={satpanchasikaReading} questionText={questionText} stability={stability} askedOn={chart.meta?.birthDate} lagnaRashi={chart.lagnas.ascRashi} lagnaDegree={chart.lagnas.ascDegreeInRashi} book={{ ascRashi: chart.lagnas.ascRashi, ascDegree: chart.lagnas.ascDegree, grahas: chart.grahas }} />
              )}
              {mode === 'satpanchasika' && satResult.error && (
                <div role="alert" className={css.alert}>
                  {satResult.error}
                </div>
              )}

              {/* ── Vedic praśna ──────────────────────────────────────────────── */}
              {mode === 'vedic' && vedicReading && (
                <VedicPrashnaPanel reading={vedicReading} questionText={questionText} stability={stability} askedOn={chart.meta?.birthDate} lagnaRashi={chart.lagnas.ascRashi} lagnaDegree={chart.lagnas.ascDegreeInRashi} />
              )}
              {mode === 'vedic' && vedicResult.error && (
                <div role="alert" className={css.alert}>
                  {vedicResult.error}
                </div>
              )}

              {/* KP Mode */}
              {mode === 'kp' && (
                <>
                  <div className="card">
                    <h3 className={css.kpTitle}>{t('page.rulingPlanets')}</h3>
                    {rulingPlanets.map((rp, i) => (
                      <div key={i} className={css.kpRow}>
                        <span className={css.kpLabel}>{rp.label}</span>
                        <span className={css.kpValue}>{typeof rp.value === 'string' ? rp.value : String(rp.value)}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {mode === 'satpanchasika' && (
          <SatpanchasikaReference status={satpanchasikaReading?.slokaStatus} />
        )}

        <PrashnaHouseReference initialHouse={VEDIC_TOPICS.find(x => x.id === vedicTopic)?.house ?? 1} />
      </main>

      <style>{`
        @keyframes pulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(201,168,76,0.4); }
          50% { box-shadow: 0 0 0 14px rgba(201,168,76,0); }
        }
        @media print {
          header, .btn, button, select, input { display: none !important; }
          body { background: white !important; color: black !important; }
          .card { border: 1px solid #ccc !important; box-shadow: none !important; }
          * { color-scheme: light !important; }
        }
      `}</style>
    </div>
  )
}
