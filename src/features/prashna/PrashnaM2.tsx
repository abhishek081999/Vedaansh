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

export function PrashnaM2() {
  const s = usePrashnaM2()
  const { t, lang, u, boldTag, now, frozen, elapsed, chart, loading, style, mounted, isMobile, mode, modeLocked, vedicTopic, questionText, showHistory, setShowHistory, history, setHistory, satResult, satpanchasikaReading, vedicResult, vedicReading, stability, setHistoryOutcome, marked, hits, rulingPlanets, formatElapsed } = s


  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-page)', display: 'flex', flexDirection: 'column' }}>

      {/* Header */}
      <header style={{ borderBottom: '1px solid var(--border)', background: 'var(--surface-1)', padding: '0.7rem 1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', position: 'sticky', top: 0, zIndex: 50 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Link href="/" style={{ fontSize: '1.4rem', textDecoration: 'none' }}></Link>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <h1 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, letterSpacing: 0 }}>{t('page.title')}</h1>
              <span style={{ fontSize: '0.6rem', padding: '1px 7px', borderRadius: 999, background: 'var(--gold-faint)', color: 'var(--gold)', fontWeight: 600, border: '1px solid var(--gold-dim)' }}>
                {t(`page.badge.${mode}`)}
              </span>
            </div>
            <p style={{ margin: 0, fontSize: '0.63rem', color: 'var(--text-muted)' }}>
              {t(`page.subtitle.${mode}`)}
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          {mounted && <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
            <span style={{ fontSize: '0.85rem', fontVariantNumeric: 'tabular-nums', fontWeight: 600, color: frozen ? 'var(--rose)' : 'var(--teal)' }}>{now.toLocaleTimeString()}</span>
            <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}>
              {frozen ? u('sinceBadge', { elapsed: formatElapsed(elapsed) }) : u('liveBadge')}
            </span>
          </div>}
          <button onClick={() => setShowHistory(h => !h)} title={t('page.historyTitle')}
            style={{ padding: '0.35rem 0.6rem', borderRadius: 7, border: '1px solid var(--border)', background: showHistory ? 'var(--gold-faint)' : 'var(--surface-2)', cursor: 'pointer', fontSize: '0.85rem' }}>
            {history.length}
          </button>
          {frozen && chart && <button onClick={() => window.print()} title={t('page.printTitle')}
            style={{ padding: '0.35rem 0.6rem', borderRadius: 7, border: '1px solid var(--border)', background: 'var(--surface-2)', cursor: 'pointer', fontSize: '0.85rem' }}>
            
          </button>}
        </div>
      </header>

      <main style={{ flex: 1, maxWidth: 1600, width: '100%', margin: '0 auto', padding: isMobile ? '1rem' : '1.25rem 1.5rem 4rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>

        {/* ── Input Panel ──────────────────────────────────────────────────────── */}
        <PrashnaM2Controls s={s} />

        {/* ── History Panel ────────────────────────────────────────────────────── */}
        {showHistory && (
          <div className="card" style={{ padding: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '0.9rem' }}>{u('historyHead', { n: history.length })}</h3>
                <p style={{ margin: '2px 0 0', fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                  {marked.length ? u('historyLog', { hits, misses: marked.length - hits, total: marked.length }) : u('historyHint')}
                </p>
              </div>
              <button onClick={() => { if (confirm(u('clearConfirm'))) { setHistory([]); localStorage.removeItem('prashna_history') } }}
                style={{ fontSize: '0.65rem', padding: '0.2rem 0.5rem', borderRadius: 5, border: '1px solid var(--border)', background: 'var(--surface-3)', cursor: 'pointer', color: 'var(--rose)' }}>
                {u('clearAll')}
              </button>
            </div>
            {history.length === 0 ? (
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>{t('page.historyEmpty')}</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', maxHeight: 320, overflowY: 'auto' }}>
                {history.map(h => {
                  const col = h.verdict === 'YES' ? 'var(--teal)' : h.verdict === 'NO' ? 'var(--rose)' : 'var(--amber)'
                  return (
                    <div key={h.id} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', padding: '0.45rem 0.65rem', background: 'var(--surface-2)', borderRadius: 7, border: '1px solid var(--border-soft)' }}>
                      <span style={{ fontWeight: 600, color: col, fontSize: '0.85rem', flexShrink: 0, width: 60, textAlign: 'center' }}>{h.verdict}<br/><span style={{ fontSize: '0.6rem', fontWeight: 400 }}>{h.confidence}%</span></span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{h.question || u('noQuestion')}</div>
                        <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)' }}>{h.system ?? `${CATEGORY_ICONS[h.category]} ${t(`category.${h.category}`)}`} · {h.location} · {new Date(h.ts).toLocaleString(lang === 'hi' ? 'hi-IN' : undefined)}</div>
                      </div>
                      <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                        <button type="button" aria-pressed={h.outcome === 'hit'} aria-label={u('cameTrue')} title={u('cameTrue')} onClick={() => setHistoryOutcome(h.id, 'hit')}
                          style={{ padding: '0.25rem 0.4rem', borderRadius: 6, cursor: 'pointer', border: `1px solid ${h.outcome === 'hit' ? 'var(--teal)' : 'var(--border-soft)'}`, background: 'var(--surface-1)', color: h.outcome === 'hit' ? 'var(--teal)' : 'var(--text-muted)', display: 'inline-flex' }}>
                          <Check size={13} aria-hidden />
                        </button>
                        <button type="button" aria-pressed={h.outcome === 'miss'} aria-label={u('notTrue')} title={u('notTrue')} onClick={() => setHistoryOutcome(h.id, 'miss')}
                          style={{ padding: '0.25rem 0.4rem', borderRadius: 6, cursor: 'pointer', border: `1px solid ${h.outcome === 'miss' ? 'var(--rose)' : 'var(--border-soft)'}`, background: 'var(--surface-1)', color: h.outcome === 'miss' ? 'var(--rose)' : 'var(--text-muted)', display: 'inline-flex' }}>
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
          <div style={{ height: '42vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'var(--surface-0)', borderRadius: 14, border: '1px dashed var(--border)', gap: '1.5rem' }}>
            <div style={{ width: 88, height: 88, borderRadius: '50%', background: 'var(--gold-faint)', border: '1px solid var(--border-bright)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2.5rem' }}><MessageCircleQuestion size={36} strokeWidth={1.5} color="var(--text-gold)" aria-hidden /></div>
            <div style={{ textAlign: 'center', maxWidth: 500 }}>
              <h2 style={{ fontFamily: 'var(--font-display)', opacity: 0.9, margin: '0 0 0.5rem' }}>{t('page.awaiting')}</h2>
              <p style={{ opacity: 0.6, lineHeight: 1.7, fontSize: '0.85rem', margin: 0 }}>
                {u('clearMind')}<br />
                {mode === 'krishneeyam' && u('awaitKrish')}
                {mode === 'satpanchasika' && u('awaitSat')}
                {u.rich('whenReady', boldTag)}
              </p>
            </div>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              {(u.raw(mode === 'satpanchasika' ? 'stepsSat' : 'stepsKrish') as string[]).map((step, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  <span style={{ width: 18, height: 18, borderRadius: '50%', background: 'var(--surface-3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.6rem', fontWeight: 600 }}>{i + 1}</span>
                  {step}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Loading ───────────────────────────────────────────────────────────── */}
        {loading && (
          <div style={{ height: '55vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'var(--surface-1)', borderRadius: 14, border: '1px solid var(--gold-faint)', gap: '1rem' }}>
            <VedaanshLoader size={48} message={u('consulting')} />
            <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', margin: 0, textAlign: 'center' }}>
              {u('casting', { what: mode === 'satpanchasika' ? u('castSat') : u('castKrish') })}
            </p>
          </div>
        )}

        {/* ── Results ──────────────────────────────────────────────────────────── */}
        {frozen && chart && !loading && (
          <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: '1.25rem', alignItems: 'flex-start' }}>

            {/* ═══ LEFT: Chart Column ══════════════════════════════════════════ */}
            <PrashnaM2ChartColumn s={s} chart={chart} />

            {/* ═══ RIGHT: Full Analysis Panel ══════════════════════════════════ */}
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>

              {/* ── Krishneeyam Oracle ──────────────────────────────────────── */}
              <PrashnaM2KrishneeyamReading s={s} chart={chart} />

              {/* ── Satpanchasika rule engine ───────────────────────────────── */}
              {mode === 'satpanchasika' && satpanchasikaReading && (
                <SatpanchasikaPanel reading={satpanchasikaReading} questionText={questionText} stability={stability} askedOn={chart.meta?.birthDate} lagnaRashi={chart.lagnas.ascRashi} lagnaDegree={chart.lagnas.ascDegreeInRashi} book={{ ascRashi: chart.lagnas.ascRashi, ascDegree: chart.lagnas.ascDegree, grahas: chart.grahas }} />
              )}
              {mode === 'satpanchasika' && satResult.error && (
                <div role="alert" style={{ fontSize: '0.78rem', color: 'var(--rose)', padding: '0.6rem 0.75rem', borderRadius: 8, border: '1px solid var(--rose)' }}>
                  {satResult.error}
                </div>
              )}

              {/* ── Vedic praśna ──────────────────────────────────────────────── */}
              {mode === 'vedic' && vedicReading && (
                <VedicPrashnaPanel reading={vedicReading} questionText={questionText} stability={stability} askedOn={chart.meta?.birthDate} lagnaRashi={chart.lagnas.ascRashi} lagnaDegree={chart.lagnas.ascDegreeInRashi} />
              )}
              {mode === 'vedic' && vedicResult.error && (
                <div role="alert" style={{ fontSize: '0.78rem', color: 'var(--rose)', padding: '0.6rem 0.75rem', borderRadius: 8, border: '1px solid var(--rose)' }}>
                  {vedicResult.error}
                </div>
              )}

              {/* KP Mode */}
              {mode === 'kp' && (
                <>
                  <div className="card">
                    <h3 style={{ fontSize: '1rem', marginBottom: '1rem' }}>{t('page.rulingPlanets')}</h3>
                    {rulingPlanets.map((rp, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', padding: '0.4rem 0', borderBottom: '1px solid var(--border-soft)' }}>
                        <span style={{ opacity: 0.6 }}>{rp.label}</span>
                        <span style={{ fontWeight: 600, color: 'var(--gold)' }}>{typeof rp.value === 'string' ? rp.value : String(rp.value)}</span>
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
