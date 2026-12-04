'use client'
// Region of the Prashna M2 workspace. Reads what it needs from usePrashnaM2().
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/ui/cn'
import { Lightbulb, Lock } from 'lucide-react'
import { LocationPicker } from '@/components/ui/LocationPicker'
import { Button } from '@/components/ui/primitives/Button'
import { type PrashnaCategory } from '@/lib/engine/krishneeyam'
import { SATPANCHASIKA_QUESTION_GROUPS, satpanchasikaGroupLabel } from '@/lib/engine/satpanchasikaEngine'
import { VEDIC_TOPICS } from '@/lib/engine/vedicPrashna'
import { KPMode, AroodhaMode, PAID_PRASHNA_MODES, CATEGORY_ICONS, suggestSatQuestion, SAT_HOUSES, RASHI_OPTIONS, BODY_PARTS } from './prashnaM2Shared'
import type { PrashnaM2State } from './usePrashnaM2'
import css from './PrashnaM2Controls.module.css'

const VERDICT_CLASS: Record<string, string> = {
  'var(--teal)': css.vTeal, 'var(--rose)': css.vRose, 'var(--amber)': css.vAmber, 'var(--gold)': css.vGold,
}

/** Question card: method, question text, moment and the Krishneeyam / Satpanchasika inputs. */
export function PrashnaM2Controls({ s }: { s: PrashnaM2State }) {
  const { t, lang, u, hi, rn, canUsePaidModes, frozen, location, setLocation, chart, isMobile, mode, modeLocked, kpNumber, setKpNumber, category, setCategory, satQuestion, setSatQuestion, satHouse, setSatHouse, vedicTopic, setVedicTopic, useCustomTime, setUseCustomTime, customTime, setCustomTime, contestRole, setContestRole, isRainySeason, setIsRainySeason, houseReference, setHouseReference, aroodhaMode, setAroodhaMode, aroodha, setAroodha, questionText, setQuestionText, bodyTouch, setBodyTouch, error, handleAction, selectMode, arudhaLagnaRashi, resolvedAroodhaRashi, satQuestionList, verdictColor } = s
  return (
    <>
      <div className={cn('card', css.root, VERDICT_CLASS[verdictColor])}>

          {/* Row 1: Mode + Question + Location + Action */}
          <div className={css.row}>
            {/* Mode */}
            <div className={css.modes}>
              {(['satpanchasika', 'krishneeyam', 'vedic', 'kp'] as KPMode[]).map(m => {
                const locked = !canUsePaidModes && PAID_PRASHNA_MODES.has(m)
                return (
                  <button key={m} onClick={() => selectMode(m)} disabled={frozen}
                    className={cn('btn btn-sm', mode === m ? 'btn-primary' : 'btn-ghost', css.modeBtn, mode === m && css.modeOn, locked && mode !== m && css.modeDim)}>
                    {locked && <Lock size={11} aria-hidden />}
                    {u(`modeBtn.${m}`)}
                  </button>
                )
              })}
            </div>
            {mode === 'kp' && !modeLocked && (
              <input type="number" className={cn('input', css.kp)} placeholder={t('page.kpPlaceholder')} value={kpNumber}
                onChange={e => setKpNumber(e.target.value === '' ? '' : Number(e.target.value))} disabled={frozen} />
            )}
            {/* Question */}
            <input type="text" className={cn('input', css.question)} placeholder={`${t('page.questionPlaceholder')}`}
              value={questionText} onChange={e => setQuestionText(e.target.value)} disabled={frozen || modeLocked} />
            {/* Location */}
            <div className={cn(css.location, (frozen || modeLocked) && css.locationOff)}>
              <LocationPicker value={location} onChange={setLocation} label={u('locationLabel')} />
            </div>
            {/* Action */}
            <button onClick={handleAction}
              className={cn('btn', frozen ? 'btn-secondary' : 'btn-primary', css.action, !frozen && modeLocked && css.actionDim)}
              disabled={!frozen && modeLocked}>
              {frozen ? u('newReadingBtn') : u('captureBtn')}
            </button>
          </div>

          {!modeLocked && (
            <div className={css.past}>
              <label className={css.inline}>
                <input type="checkbox" checked={useCustomTime} disabled={frozen} onChange={e => setUseCustomTime(e.target.checked)} />
                {t('page.pastQuestion')}
              </label>
              {useCustomTime && (
                <input type="datetime-local" className={cn('input', css.dateInput)} aria-label={t('page.pastAria')}
                  value={customTime} disabled={frozen} onChange={e => setCustomTime(e.target.value)} />
              )}
              {useCustomTime && <span className={css.muted}>{t('page.pastHint')}</span>}
            </div>
          )}

          {mode === 'vedic' && !modeLocked && (
            <div className={css.stack}>
              <div className={css.kicker}>
                {t('page.matter')} <span className={css.goldText}>· {t('page.matterHint')}</span>
              </div>
              <div role="radiogroup" aria-label={t('page.matterAria')} className={css.choices}>
                {VEDIC_TOPICS.map(topic => {
                  const active = vedicTopic === topic.id
                  return (
                    <button key={topic.id} type="button" role="radio" aria-checked={active} onClick={() => setVedicTopic(topic.id)}
                      className={cn(css.choice, active && css.choiceOn)}>
                      <span className={css.choiceLabel}>{t(`topics.${topic.id}.label`)}</span>
                      <span className={css.choiceHint}>{t(`topics.${topic.id}.hint`)}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {modeLocked && (
            <div className={css.locked}>
              <div className={css.lockedText}>
                <Lock size={14} aria-hidden className={css.lockIcon} />
                {t('page.goldRequired', { mode: t(`page.mode.${mode}`) })}
              </div>
              <Link href="/pricing" className={css.plainLink}>
                <Button variant="primary" size="sm">{t('page.viewPlans')}</Button>
              </Link>
            </div>
          )}

          {/* Row 2: Categories + Aroodha + Body Touch (Krishneeyam only) */}
          {mode === 'krishneeyam' && !modeLocked && (
            <div className={css.kStack}>
              {/* House reference: Udaya vs Arudha Lagna */}
              <div className={css.houseRef}>
                <div className={css.houseRefText}>
                  <div className={css.houseRefTitle}>{t('page.houseRefTitle')}</div>
                  <div className={css.houseRefHint}>
                    {u('houseRefHint')}
                  </div>
                </div>
                <div className={css.refBtns}>
                  {([
                    { id: 'udaya' as const, label: t('page.udaya'), sub: chart ? rn(chart.lagnas.ascRashi) : '—' },
                    { id: 'arudha' as const, label: t('page.arudha'), sub: chart && arudhaLagnaRashi ? rn(arudhaLagnaRashi) : '—' },
                  ]).map(ref => (
                    <button key={ref.id} type="button" disabled={frozen} onClick={() => setHouseReference(ref.id)}
                      className={cn(css.ref, houseReference === ref.id && css.refOn, frozen && css.refFrozen)}>
                      <div className={css.refLabel}>{ref.label}</div>
                      <div className={css.refSub}>{ref.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

            <div className={css.rowTop}>
              {/* Category picker */}
              <div className={css.catCol}>
                <div className={css.catTitle}>{t('page.queryCategory')}</div>
                <div className={cn(css.cats, isMobile && css.catsMobile)}>
                  {(Object.keys(CATEGORY_ICONS) as PrashnaCategory[]).map(cat => (
                    <button key={cat} onClick={() => setCategory(cat)} disabled={frozen}
                      title={t(`category.${cat}`)}
                      className={cn(css.cat, category === cat && css.catOn)}>
                      <span className={css.catIcon}>{CATEGORY_ICONS[cat]}</span>
                      <span className={css.catLabel}>
                        {t(`category.${cat}`)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Aroodha (Sparsha) + Body Touch */}
              <div className={css.fields}>
                <div className={css.aroodhaField}>
                  <label className={css.fieldLabel}>{t('page.aroodhaTitle')}</label>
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
                    <select className={cn('input', css.mt4)} value={aroodha} disabled={frozen}
                      onChange={e => setAroodha(e.target.value === '' ? '' : Number(e.target.value))}>
                      <option value="">{t('page.selectSign')}</option>
                      {RASHI_OPTIONS.map(r => <option key={r.value} value={r.value}>{hi ? `${r.value}. ${rn(r.value)}` : r.label}</option>)}
                    </select>
                  )}
                  <p className={css.fieldHint}>
                    {aroodhaMode === 'manual' ? u('aroodhaManualHint') : resolvedAroodhaRashi && chart ? u('aroodhaUsing', { sign: rn(resolvedAroodhaRashi) }) : u('aroodhaHint')}
                  </p>
                </div>
                <div className={css.bodyField}>
                  <label className={css.fieldLabel}>{t('page.bodyTouch')}</label>
                  <select className="input" value={bodyTouch} disabled={frozen} onChange={e => setBodyTouch(e.target.value)}>
                    {BODY_PARTS.map(b => <option key={b.value} value={b.value}>{hi ? `${t(`body.${b.value || 'none'}`)} ${b.label.match(/[✓~✗]$/u)?.[0] ?? ''}`.trim() : b.label}</option>)}
                  </select>
                  <p className={css.fieldHint}>{t('page.bodyHint')}</p>
                </div>
              </div>
            </div>
            </div>
          )}

          {/* Row 2b: Satpanchasika question picker */}
          {mode === 'satpanchasika' && (
            <div className={css.stack}>
              <div className={css.kicker}>
                {u('questionType')} <span className={css.goldText}>· {t('page.satIntro')}</span>
              </div>
              {(() => {
                const suggested = suggestSatQuestion(questionText)
                if (!suggested || suggested === satQuestion) return null
                const label = satQuestionList.find(q => q.id === suggested)?.label
                return (
                  <button type="button" onClick={() => setSatQuestion(suggested)} className={css.suggest}>
                    <Lightbulb size={12} aria-hidden /> {u('suggest', { label: label ?? '' })}
                  </button>
                )
              })()}
              <div role="radiogroup" aria-label={u('questionType')} className={css.groups}>
                {SATPANCHASIKA_QUESTION_GROUPS.map(group => (
                  <div key={group}>
                    <div className={css.groupTitle}>{satpanchasikaGroupLabel(group, lang)}</div>
                    <div className={css.choices}>
                      {satQuestionList.filter(q => q.group === group).map(q => {
                        const active = satQuestion === q.id
                        return (
                          <button key={q.id} type="button" role="radio" aria-checked={active} onClick={() => setSatQuestion(q.id)}
                            className={cn(css.choice, active && css.choiceOn)}>
                            <span className={css.choiceLabel}>{q.label}</span>
                            <span className={css.choiceHint}>{q.hint}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
              {satQuestion === 'any_house' && (
                <label className={css.opt}>
                  {u('houseToJudge')}
                  <select className={cn('input', css.houseSelect)} value={satHouse} onChange={e => setSatHouse(Number(e.target.value))}>
                    {SAT_HOUSES.map((label, i) => <option key={label} value={i + 1}>{i + 1}. {hi ? t(`satHouse.${i + 1}`) : label}</option>)}
                  </select>
                </label>
              )}
              {satQuestion === 'contest' && (
                <div className={css.opt}>
                  <span>{t('page.yourSide')}</span>
                  {([
                    { id: 'defender' as const, label: t('page.defender') },
                    { id: 'challenger' as const, label: t('page.challenger') },
                  ]).map(o => (
                    <button key={o.id} type="button" onClick={() => setContestRole(o.id)} aria-pressed={contestRole === o.id}
                      className={cn('btn btn-sm', contestRole === o.id ? 'btn-primary' : 'btn-ghost', css.sideBtn)}>
                      {o.label}
                    </button>
                  ))}
                </div>
              )}
              {satQuestion === 'rain' && (
                <label className={cn(css.opt, css.optNoWrap)}>
                  <input type="checkbox" checked={isRainySeason} onChange={e => setIsRainySeason(e.target.checked)} />
                  {u('rainy')}
                </label>
              )}
            </div>
          )}

          {/* Frozen timestamp */}
          {frozen && chart && (
            <div className={css.frozenLine}>
              {u('frozenAt')} <strong className={css.rose}>{chart.meta?.birthDate} {chart.meta?.birthTime}</strong>
              {' · '}{location.name}
            </div>
          )}
          {error && (
            <div className={css.error}>
              {error}
            </div>
          )}
        </div>
    </>
  )
}
