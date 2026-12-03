'use client'
// Region of the Prashna M2 workspace. Reads what it needs from usePrashnaM2().
import { Link } from '@/i18n/navigation'
import { interactiveTransition } from '@/lib/ui/transitions'
import { Lightbulb, Lock } from 'lucide-react'
import { LocationPicker } from '@/components/ui/LocationPicker'
import { Button } from '@/components/ui/primitives/Button'
import { type PrashnaCategory } from '@/lib/engine/krishneeyam'
import { SATPANCHASIKA_QUESTION_GROUPS, satpanchasikaGroupLabel } from '@/lib/engine/satpanchasikaEngine'
import { VEDIC_TOPICS } from '@/lib/engine/vedicPrashna'
import { KPMode, AroodhaMode, PAID_PRASHNA_MODES, CATEGORY_ICONS, suggestSatQuestion, SAT_HOUSES, RASHI_OPTIONS, BODY_PARTS } from './prashnaM2Shared'
import type { PrashnaM2State } from './usePrashnaM2'

/** Question card: method, question text, moment and the Krishneeyam / Satpanchasika inputs. */
export function PrashnaM2Controls({ s }: { s: PrashnaM2State }) {
  const { t, lang, u, hi, rn, canUsePaidModes, frozen, location, setLocation, chart, isMobile, mode, modeLocked, kpNumber, setKpNumber, category, setCategory, satQuestion, setSatQuestion, satHouse, setSatHouse, vedicTopic, setVedicTopic, useCustomTime, setUseCustomTime, customTime, setCustomTime, contestRole, setContestRole, isRainySeason, setIsRainySeason, houseReference, setHouseReference, aroodhaMode, setAroodhaMode, aroodha, setAroodha, questionText, setQuestionText, bodyTouch, setBodyTouch, error, handleAction, selectMode, arudhaLagnaRashi, resolvedAroodhaRashi, satQuestionList, verdictColor } = s
  return (
    <>
      <div className="card" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>

          {/* Row 1: Mode + Question + Location + Action */}
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            {/* Mode */}
            <div style={{ display: 'flex', gap: '4px', flexShrink: 0, flexWrap: 'wrap', maxWidth: '100%' }}>
              {(['satpanchasika', 'krishneeyam', 'vedic', 'kp'] as KPMode[]).map(m => {
                const locked = !canUsePaidModes && PAID_PRASHNA_MODES.has(m)
                return (
                  <button key={m} onClick={() => selectMode(m)} disabled={frozen}
                    className={`btn btn-sm ${mode === m ? 'btn-primary' : 'btn-ghost'}`}
                    style={{
                      fontSize: '0.68rem', fontWeight: mode === m ? 700 : 400, whiteSpace: 'nowrap',
                      display: 'inline-flex', alignItems: 'center', gap: 4,
                      opacity: locked && mode !== m ? 0.85 : 1,
                    }}>
                    {locked && <Lock size={11} aria-hidden />}
                    {u(`modeBtn.${m}`)}
                  </button>
                )
              })}
            </div>
            {mode === 'kp' && !modeLocked && (
              <input type="number" className="input" placeholder={t('page.kpPlaceholder')} value={kpNumber} style={{ width: 160 }}
                onChange={e => setKpNumber(e.target.value === '' ? '' : Number(e.target.value))} disabled={frozen} />
            )}
            {/* Question */}
            <input type="text" className="input" placeholder={`${t('page.questionPlaceholder')}`}
              value={questionText} onChange={e => setQuestionText(e.target.value)} disabled={frozen || modeLocked}
              style={{ flex: 1, minWidth: 180, fontSize: '0.82rem' }} />
            {/* Location */}
            <div style={{ flexShrink: 0, opacity: frozen || modeLocked ? 0.55 : 1, pointerEvents: frozen || modeLocked ? 'none' : 'auto' }}>
              <LocationPicker value={location} onChange={setLocation} label={u('locationLabel')} />
            </div>
            {/* Action */}
            <button onClick={handleAction}
              className={`btn ${frozen ? 'btn-secondary' : 'btn-primary'}`}
              disabled={!frozen && modeLocked}
              style={{ height: 40, fontSize: '0.88rem', fontWeight: 600, letterSpacing: 0, flexShrink: 0, whiteSpace: 'nowrap', opacity: !frozen && modeLocked ? 0.55 : 1 }}>
              {frozen ? u('newReadingBtn') : u('captureBtn')}
            </button>
          </div>

          {!modeLocked && (
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem', fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <input type="checkbox" checked={useCustomTime} disabled={frozen} onChange={e => setUseCustomTime(e.target.checked)} />
                {t('page.pastQuestion')}
              </label>
              {useCustomTime && (
                <input type="datetime-local" className="input" aria-label={t('page.pastAria')}
                  value={customTime} disabled={frozen} onChange={e => setCustomTime(e.target.value)} style={{ fontSize: '0.78rem', maxWidth: '100%' }} />
              )}
              {useCustomTime && <span style={{ color: 'var(--text-muted)' }}>{t('page.pastHint')}</span>}
            </div>
          )}

          {mode === 'vedic' && !modeLocked && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ fontSize: '0.64rem', color: 'var(--text-muted)', textTransform: 'none', letterSpacing: 0 }}>
                {t('page.matter')} <span style={{ color: 'var(--gold)' }}>· {t('page.matterHint')}</span>
              </div>
              <div role="radiogroup" aria-label={t('page.matterAria')} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '0.35rem' }}>
                {VEDIC_TOPICS.map(topic => {
                  const active = vedicTopic === topic.id
                  return (
                    <button key={topic.id} type="button" role="radio" aria-checked={active} onClick={() => setVedicTopic(topic.id)}
                      style={{ textAlign: 'left', padding: '0.4rem 0.55rem', borderRadius: 8, cursor: 'pointer', border: active ? '2px solid var(--gold)' : '1px solid var(--border-soft)', background: active ? 'var(--gold-faint)' : 'var(--surface-2)' }}>
                      <span style={{ display: 'block', fontSize: '0.72rem', fontWeight: 600, color: active ? 'var(--text-gold)' : 'var(--text-secondary)', lineHeight: 1.3 }}>{t(`topics.${topic.id}.label`)}</span>
                      <span style={{ display: 'block', fontSize: '0.62rem', color: 'var(--text-muted)', lineHeight: 1.3, marginTop: 1 }}>{t(`topics.${topic.id}.hint`)}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {modeLocked && (
            <div style={{
              padding: '0.85rem 1rem',
              background: 'var(--surface-3)',
              borderRadius: 'var(--r-md)',
              border: '1px solid var(--gold-faint)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: '0.55rem',
            }}>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                <Lock size={14} aria-hidden style={{ verticalAlign: '-2px', marginRight: 6 }} />
                {t('page.goldRequired', { mode: t(`page.mode.${mode}`) })}
              </div>
              <Link href="/pricing" style={{ textDecoration: 'none' }}>
                <Button variant="primary" size="sm">{t('page.viewPlans')}</Button>
              </Link>
            </div>
          )}

          {/* Row 2: Categories + Aroodha + Body Touch (Krishneeyam only) */}
          {mode === 'krishneeyam' && !modeLocked && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {/* House reference: Udaya vs Arudha Lagna */}
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center', padding: '0.55rem 0.7rem', background: 'var(--surface-2)', borderRadius: 8, border: '1px solid var(--border-soft)' }}>
                <div style={{ flex: '1 1 140px' }}>
                  <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'none', letterSpacing: 0, marginBottom: 4 }}>{t('page.houseRefTitle')}</div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                    {u('houseRefHint')}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                  {([
                    { id: 'udaya' as const, label: t('page.udaya'), sub: chart ? rn(chart.lagnas.ascRashi) : '—' },
                    { id: 'arudha' as const, label: t('page.arudha'), sub: chart && arudhaLagnaRashi ? rn(arudhaLagnaRashi) : '—' },
                  ]).map(ref => (
                    <button key={ref.id} type="button" disabled={frozen} onClick={() => setHouseReference(ref.id)}
                      style={{
                        border: houseReference === ref.id ? '2px solid var(--gold)' : '1px solid var(--border-soft)',
                        borderRadius: 8, padding: '0.4rem 0.65rem', cursor: frozen ? 'not-allowed' : 'pointer',
                        background: houseReference === ref.id ? 'var(--gold-faint)' : 'var(--surface-1)',
                        minWidth: 108, textAlign: 'left',
                      }}>
                      <div style={{ fontSize: '0.68rem', fontWeight: 600, color: houseReference === ref.id ? 'var(--gold)' : 'var(--text-secondary)' }}>{ref.label}</div>
                      <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)' }}>{ref.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'flex-start' }}>
              {/* Category picker */}
              <div style={{ flex: 1, minWidth: 320 }}>
                <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'none', letterSpacing: 0, marginBottom: '0.35rem' }}>{t('page.queryCategory')}</div>
                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(4, 1fr)' : 'repeat(8, 1fr)', gap: '4px' }}>
                  {(Object.keys(CATEGORY_ICONS) as PrashnaCategory[]).map(cat => (
                    <button key={cat} onClick={() => setCategory(cat)} disabled={frozen}
                      title={t(`category.${cat}`)}
                      style={{
                        border: category === cat ? `2px solid ${verdictColor}` : '1px solid var(--border-soft)',
                        borderRadius: 7, padding: '0.3rem 0.15rem',
                        background: category === cat ? `${verdictColor}18` : 'var(--surface-2)',
                        cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
                        transition: interactiveTransition('0.15s'),
                      }}>
                      <span style={{ fontSize: '1rem' }}>{CATEGORY_ICONS[cat]}</span>
                      <span style={{ fontSize: '0.48rem', color: category === cat ? verdictColor : 'var(--text-muted)', fontWeight: 600, lineHeight: 1.2, textAlign: 'center' }}>
                        {t(`category.${cat}`)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Aroodha (Sparsha) + Body Touch */}
              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                <div style={{ minWidth: 175 }}>
                  <label style={{ display: 'block', fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'none', marginBottom: 3 }}>{t('page.aroodhaTitle')}</label>
                  <select className="input" value={aroodhaMode} disabled={frozen}
                    onChange={e => {
                      const m = e.target.value as AroodhaMode
                      setAroodhaMode(m)
                      if (m !== 'manual') setAroodha('')
                    }}>
                    <option value="auto_lagna">{t('page.aroodhaSameUdaya')}</option>
                    <option value="auto_al">{t('page.aroodhaSameAl')}</option>
                    <option value="manual">{t('page.aroodhaManual')}</option>
                  </select>
                  {aroodhaMode === 'manual' && (
                    <select className="input" value={aroodha} disabled={frozen} style={{ marginTop: 4 }}
                      onChange={e => setAroodha(e.target.value === '' ? '' : Number(e.target.value))}>
                      <option value="">{t('page.selectSign')}</option>
                      {RASHI_OPTIONS.map(r => <option key={r.value} value={r.value}>{hi ? `${r.value}. ${rn(r.value)}` : r.label}</option>)}
                    </select>
                  )}
                  <p style={{ fontSize: '0.56rem', color: 'var(--text-muted)', margin: '2px 0 0' }}>
                    {aroodhaMode === 'manual' ? u('aroodhaManualHint') : resolvedAroodhaRashi && chart ? u('aroodhaUsing', { sign: rn(resolvedAroodhaRashi) }) : u('aroodhaHint')}
                  </p>
                </div>
                <div style={{ minWidth: 155 }}>
                  <label style={{ display: 'block', fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'none', marginBottom: 3 }}>{t('page.bodyTouch')}</label>
                  <select className="input" value={bodyTouch} disabled={frozen} onChange={e => setBodyTouch(e.target.value)}>
                    {BODY_PARTS.map(b => <option key={b.value} value={b.value}>{hi ? `${t(`body.${b.value || 'none'}`)} ${b.label.match(/[✓~✗]$/u)?.[0] ?? ''}`.trim() : b.label}</option>)}
                  </select>
                  <p style={{ fontSize: '0.56rem', color: 'var(--text-muted)', margin: '2px 0 0' }}>{t('page.bodyHint')}</p>
                </div>
              </div>
            </div>
            </div>
          )}

          {/* Row 2b: Satpanchasika question picker */}
          {mode === 'satpanchasika' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ fontSize: '0.64rem', color: 'var(--text-muted)', textTransform: 'none', letterSpacing: 0 }}>
                {u('questionType')} <span style={{ color: 'var(--gold)' }}>· {t('page.satIntro')}</span>
              </div>
              {(() => {
                const suggested = suggestSatQuestion(questionText)
                if (!suggested || suggested === satQuestion) return null
                const label = satQuestionList.find(q => q.id === suggested)?.label
                return (
                  <button type="button" onClick={() => setSatQuestion(suggested)}
                    style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.3rem 0.6rem', borderRadius: 999, border: '1px solid var(--gold)', background: 'var(--gold-faint)', color: 'var(--text-gold)', fontSize: '0.7rem', fontWeight: 600, cursor: 'pointer' }}>
                    <Lightbulb size={12} aria-hidden /> {u('suggest', { label: label ?? '' })}
                  </button>
                )
              })()}
              <div role="radiogroup" aria-label={u('questionType')} style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                {SATPANCHASIKA_QUESTION_GROUPS.map(group => (
                  <div key={group}>
                    <div style={{ fontSize: '0.66rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>{satpanchasikaGroupLabel(group, lang)}</div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '0.35rem' }}>
                      {satQuestionList.filter(q => q.group === group).map(q => {
                        const active = satQuestion === q.id
                        return (
                          <button key={q.id} type="button" role="radio" aria-checked={active} onClick={() => setSatQuestion(q.id)}
                            style={{ textAlign: 'left', padding: '0.4rem 0.55rem', borderRadius: 8, cursor: 'pointer', border: active ? '2px solid var(--gold)' : '1px solid var(--border-soft)', background: active ? 'var(--gold-faint)' : 'var(--surface-2)' }}>
                            <span style={{ display: 'block', fontSize: '0.72rem', fontWeight: 600, color: active ? 'var(--text-gold)' : 'var(--text-secondary)', lineHeight: 1.3 }}>{q.label}</span>
                            <span style={{ display: 'block', fontSize: '0.62rem', color: 'var(--text-muted)', lineHeight: 1.3, marginTop: 1 }}>{q.hint}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
              {satQuestion === 'any_house' && (
                <label style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.4rem', fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                  {u('houseToJudge')}
                  <select className="input" value={satHouse} onChange={e => setSatHouse(Number(e.target.value))} style={{ fontSize: '0.78rem', width: 'auto' }}>
                    {SAT_HOUSES.map((label, i) => <option key={label} value={i + 1}>{i + 1}. {hi ? t(`satHouse.${i + 1}`) : label}</option>)}
                  </select>
                </label>
              )}
              {satQuestion === 'contest' && (
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.4rem', fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                  <span>{t('page.yourSide')}</span>
                  {([
                    { id: 'defender' as const, label: t('page.defender') },
                    { id: 'challenger' as const, label: t('page.challenger') },
                  ]).map(o => (
                    <button key={o.id} type="button" onClick={() => setContestRole(o.id)} aria-pressed={contestRole === o.id}
                      className={`btn btn-sm ${contestRole === o.id ? 'btn-primary' : 'btn-ghost'}`} style={{ fontSize: '0.68rem' }}>
                      {o.label}
                    </button>
                  ))}
                </div>
              )}
              {satQuestion === 'rain' && (
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                  <input type="checkbox" checked={isRainySeason} onChange={e => setIsRainySeason(e.target.checked)} />
                  {u('rainy')}
                </label>
              )}
            </div>
          )}

          {/* Frozen timestamp */}
          {frozen && chart && (
            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
              {u('frozenAt')} <strong style={{ color: 'var(--rose)' }}>{chart.meta?.birthDate} {chart.meta?.birthTime}</strong>
              {' · '}{location.name}
            </div>
          )}
          {error && (
            <div style={{ fontSize: '0.75rem', color: 'var(--rose)', padding: '0.5rem 0.65rem', background: 'var(--rose)12', borderRadius: 8, border: '1px solid var(--rose)' }}>
              {error}
            </div>
          )}
        </div>
    </>
  )
}
