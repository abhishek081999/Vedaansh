'use client'
// Region of the Prashna M2 workspace. Reads what it needs from usePrashnaM2().
import { GRAHA_HI } from '@/i18n/jyotish'
import { Check, Minus, X } from 'lucide-react'
import { CATEGORY_ICONS, Chip, SectionCard, BulletList, IndicatorRow } from './prashnaM2Shared'
import type { PrashnaM2State } from './usePrashnaM2'

/** Krishneeyam reading for the frozen chart. */
export function PrashnaM2KrishneeyamReading({ s, chart }: { s: PrashnaM2State; chart: NonNullable<PrashnaM2State['chart']> }) {
  const { t, u, hi, rn, goldTag, isMobile, mode, category, questionText, arudhaLagnaRashi, resolvedAroodhaRashi, krishneeyamResult, verdictColor, Collapsible } = s
  return (
    <>
      {mode === 'krishneeyam' && krishneeyamResult && (() => {
                const r = krishneeyamResult
                return (
                  <>
                    {/* ═ VERDICT BANNER ═════════════════════════════════════ */}
                    <div style={{ borderRadius: 12, border: `2px solid ${verdictColor}`, background: `${verdictColor}0d`, overflow: 'hidden', position: 'relative' }}>
                      <div style={{ height: 4, background: `linear-gradient(90deg, ${verdictColor}, ${verdictColor}60)` }} />
                      <div style={{ padding: '1rem 1.25rem' }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '0.6rem', color: verdictColor, textTransform: 'none', letterSpacing: 0, marginBottom: 4 }}>
                              {u('oracle', { cat: `${CATEGORY_ICONS[category]} ${t(`category.${category}`)}` })}
                            </div>
                            <h2 style={{ fontSize: isMobile ? '1.4rem' : '1.6rem', margin: '0 0 0.25rem', color: verdictColor, fontFamily: 'var(--font-display)', lineHeight: 1.2 }}>
                              {r.headline}
                            </h2>
                            {questionText && <p style={{ fontSize: '0.78rem', opacity: 0.7, fontStyle: 'normal', margin: '0 0 0.5rem' }}>&quot;{questionText}&quot;</p>}
                          </div>
                          <div style={{ textAlign: 'center', flexShrink: 0 }}>
                            <div style={{ fontSize: '2.5rem', fontWeight: 600, color: verdictColor, lineHeight: 1, fontFamily: 'var(--font-display)' }}>{r.verdict}</div>
                            <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', marginTop: 2 }}>{t('page.verdict')}</div>
                          </div>
                        </div>

                        {/* Confidence meter */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.5rem' }}>
                          <div style={{ flex: 1, height: 8, background: 'var(--border)', borderRadius: 4, overflow: 'hidden' }}>
                            <div style={{ height: '100%', width: `${r.confidence}%`, background: `linear-gradient(90deg, ${verdictColor}80, ${verdictColor})`, borderRadius: 4, transition: 'width 0.6s ease' }} />
                          </div>
                          <span style={{ fontSize: '0.82rem', fontWeight: 600, color: verdictColor, flexShrink: 0 }}>{t('page.confidence', { n: r.confidence })}</span>
                        </div>

                        {/* Rashmi Score */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.5rem' }}>
                          <div style={{ flex: 1, height: 5, background: 'var(--border)', borderRadius: 4, overflow: 'hidden' }}>
                            <div style={{ height: '100%', width: `${Math.min(100, r.rashmiScore / 25)}%`, background: 'linear-gradient(90deg, var(--amber)60, var(--amber))', borderRadius: 4 }} />
                          </div>
                          <span style={{ fontSize: '0.72rem', color: 'var(--amber)', flexShrink: 0 }}>{u('rashmi', { n: r.rashmiScore })}</span>
                        </div>
                      </div>
                    </div>

                    {/* House reference banner */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center', padding: '0.5rem 0.75rem', background: 'var(--surface-2)', borderRadius: 8, border: '1px solid var(--border-soft)' }}>
                      <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'none', letterSpacing: 0 }}>{t('page.reading')}</span>
                      <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--gold)' }}>{r.houseReference.label}</span>
                      <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>·</span>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                        {u('udayaShort', { sign: rn(chart.lagnas.ascRashi) })}
                        {arudhaLagnaRashi ? u('alShort', { sign: rn(arudhaLagnaRashi) }) : ''}
                        {resolvedAroodhaRashi ? u('sparshaShort', { sign: rn(resolvedAroodhaRashi) }) : ''}
                      </span>
                    </div>

                    {/* ═ CORE INDICATORS GRID ══════════════════════════════ */}
                    <SectionCard title={u('coreTitle', { ref: r.houseReference.type === 'arudha' ? t('page.arudha') : t('page.udaya') })} icon="" accent="var(--teal)">
                      <p style={{ fontSize: '0.68rem', color: 'var(--text-muted)', margin: '0 0 0.5rem', lineHeight: 1.45 }}>
                        {u.rich('computedFrom', { ...goldTag, sign: rn(r.coreLagnaRashi), suffix: r.houseReference.type === 'arudha' ? u('alSuffix') : u('risingSuffix') })}
                      </p>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.4rem', marginBottom: '0.5rem' }}>
                        <Chip label={u('ascType')} value={r.ascendantType} color={r.ascendantTypeResult === 'good' ? 'var(--teal)' : r.ascendantTypeResult === 'bad' ? 'var(--rose)' : 'var(--gold)'} />
                        <Chip label={u('signMukha')} value={r.signType} color={r.signTypeResult === 'good' ? 'var(--teal)' : r.signTypeResult === 'bad' ? 'var(--rose)' : 'var(--gold)'} />
                        <Chip label={r.aroodhaRelationLabel} value={r.aroodhaUdayaRelation.split(' — ')[0]} color={r.aroodhaUdayaResult === 'good' ? 'var(--teal)' : 'var(--rose)'} />
                        <Chip label={u('chathra')} value={`${rn(r.chhatraRashi)} ${r.chhatraIsObstacle ? u('obstacleTag') : u('favorableTag')}`} color={r.chhatraIsObstacle ? 'var(--rose)' : 'var(--teal)'} />
                      </div>
                      <IndicatorRow label={u('ascendant')} value={r.ascendantType} ok={r.ascendantTypeResult === 'good'} />
                      <IndicatorRow label={u('signMukha')} value={r.signType} ok={r.signTypeResult === 'good'} />
                      <IndicatorRow label={r.aroodhaRelationLabel} value={r.aroodhaUdayaRelation} ok={r.aroodhaUdayaResult === 'good'} />
                      <IndicatorRow label={u('chathra')} value={`${rn(r.chhatraRashi)} — ${r.chhatraIsObstacle ? u('obstacleFrom', { ref: r.houseReference.type === 'arudha' ? 'AL' : u('udaya') }) : u('favorable')}`} ok={!r.chhatraIsObstacle} />
                      <IndicatorRow label={t('page.udayaLagna')} value={rn(chart.lagnas.ascRashi)} ok={null} />
                      {arudhaLagnaRashi && (
                        <IndicatorRow label={`${t('page.arudhaLagna')} (AL)`} value={rn(arudhaLagnaRashi)} ok={null} />
                      )}
                      {resolvedAroodhaRashi && (
                        <IndicatorRow label={t('page.aroodhaSparsha')} value={rn(resolvedAroodhaRashi)} ok={null} />
                      )}
                      {r.bodyTouchResult && (
                        <div style={{ marginTop: '0.5rem', padding: '0.4rem 0.6rem', background: 'var(--surface-2)', borderRadius: 6, fontSize: '0.72rem', color: 'var(--gold)' }}>
                          <strong>{t('page.mushti')}</strong> {r.bodyTouchResult}
                        </div>
                      )}
                      {r.planetInAscendantEffect && (
                        <div style={{ marginTop: '0.4rem', padding: '0.4rem 0.6rem', background: 'var(--surface-2)', borderRadius: 6, fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                          <strong>{t('page.planetInAsc')}</strong> {r.planetInAscendantEffect}
                        </div>
                      )}
                    </SectionCard>

                    {/* Planet houses from selected reference */}
                    <SectionCard title={u('housesFrom', { ref: r.houseReference.type === 'arudha' ? u('fromAl') : u('fromUdaya') })} icon="" accent="var(--gold)">
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.3rem', fontSize: '0.68rem' }}>
                        {r.planetHousesFromReference.map(ph => (
                          <div key={ph.id} style={{ padding: '0.3rem 0.45rem', background: 'var(--surface-2)', borderRadius: 5, display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'var(--gold)', fontWeight: 600 }}>{hi ? GRAHA_HI[ph.id as keyof typeof GRAHA_HI] ?? ph.name : ph.name}</span>
                            <span style={{ color: 'var(--text-muted)' }}>H{ph.house}</span>
                          </div>
                        ))}
                      </div>
                    </SectionCard>

                    {/* ═ DREKKANA + ELEMENTS 2-col ══════════════════════════ */}
                    <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '0.75rem' }}>
                      {/* Drekkana */}
                      <SectionCard title={u('drekkana')} icon="" accent="var(--teal)">
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>{t('page.krishneeyamNote')}</div>
                        <div style={{ fontWeight: 600, color: 'var(--gold)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>{u('lord', { lord: r.drekkanaAnalysis.lord.split(' [')[0] ?? '' })}</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.72rem' }}>
                          <div>{t('page.bodyPart')} <strong style={{ color: 'var(--accent)' }}>{r.drekkanaAnalysis.bodyPart}</strong></div>
                          <div style={{ color: 'var(--text-muted)' }}>{u('right', { v: r.drekkanaAnalysis.rightSide })}</div>
                          <div style={{ color: 'var(--text-muted)' }}>{u('left', { v: r.drekkanaAnalysis.leftSide })}</div>
                          <div style={{ color: 'var(--text-muted)' }}>{u('seventh', { v: r.drekkanaAnalysis.seventhSign })}</div>
                        </div>
                      </SectionCard>

                      {/* Five Elements + Height + Place */}
                      <SectionCard title={u('element')} icon="" accent="var(--amber)">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.73rem' }}>
                          <div style={{ padding: '0.3rem 0.5rem', background: 'var(--surface-2)', borderRadius: 5 }}>
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.6rem' }}>{t('page.fiveElement')}</span>
                            <div style={{ color: 'var(--accent)', fontWeight: 600 }}>{r.subjectElement}</div>
                          </div>
                          <div style={{ padding: '0.3rem 0.5rem', background: 'var(--surface-2)', borderRadius: 5 }}>
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.6rem' }}>{t('page.signHeight')}</span>
                            <div style={{ color: 'var(--gold)', fontWeight: 600 }}>{r.signHeight}</div>
                          </div>
                          <div style={{ padding: '0.3rem 0.5rem', background: 'var(--surface-2)', borderRadius: 5 }}>
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.6rem' }}>{t('page.locationCh')}</span>
                            <div style={{ color: 'var(--teal)', fontWeight: 600 }}>{r.signPlace}</div>
                          </div>
                        </div>
                      </SectionCard>
                    </div>

                    {/* ═ TIMING ══════════════════════════════════════════════ */}
                    <SectionCard title={u('timingTitle')} icon="" accent="var(--amber)">
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.4rem', marginBottom: '0.5rem' }}>
                        <div style={{ textAlign: 'center', padding: '0.5rem', background: 'var(--surface-2)', borderRadius: 7 }}>
                          <div style={{ fontSize: '0.57rem', color: 'var(--text-muted)', textTransform: 'none' }}>{t('page.earliest')}</div>
                          <div style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--teal)' }}>{r.timing.rangeMin}</div>
                        </div>
                        <div style={{ textAlign: 'center', padding: '0.5rem', background: 'var(--surface-2)', borderRadius: 7 }}>
                          <div style={{ fontSize: '0.57rem', color: 'var(--text-muted)', textTransform: 'none' }}>{t('page.significator')}</div>
                          <div style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--gold)' }}>{r.timing.significatorPlanet}</div>
                          <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}>{t('page.planet')}</div>
                        </div>
                        <div style={{ textAlign: 'center', padding: '0.5rem', background: 'var(--surface-2)', borderRadius: 7 }}>
                          <div style={{ fontSize: '0.57rem', color: 'var(--text-muted)', textTransform: 'none' }}>{t('page.latest')}</div>
                          <div style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--rose)' }}>{r.timing.rangeMax}</div>
                        </div>
                      </div>
                      <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{r.timing.description}</div>
                    </SectionCard>

                    {/* ═ QUERIST PROFILE + MOON YOGA + PAST/PRESENT/FUTURE ══ */}
                    <Collapsible id="querist" title={u('querist')} icon="" accent="var(--rose)">
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                        {/* Guna */}
                        <div style={{ padding: '0.5rem 0.75rem', background: 'var(--surface-2)', borderRadius: 7, fontSize: '0.73rem' }}>
                          <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'none', marginBottom: 3 }}>{t('page.guna')}</div>
                          <div style={{ color: 'var(--gold)', fontWeight: 600 }}>{r.queristGuna}</div>
                        </div>
                        {/* Physical Features */}
                        <div style={{ padding: '0.5rem 0.75rem', background: 'var(--surface-2)', borderRadius: 7, fontSize: '0.72rem' }}>
                          <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'none', marginBottom: 3 }}>{t('page.features')}</div>
                          <div style={{ color: 'var(--text-secondary)', lineHeight: 1.5 }}>{r.planetPhysicalFeatures}</div>
                        </div>
                        {/* Moon Yoga */}
                        <div style={{ padding: '0.5rem 0.75rem', background: 'var(--surface-2)', borderRadius: 7, fontSize: '0.73rem' }}>
                          <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'none', marginBottom: 3 }}>{t('page.moonYoga')}</div>
                          <div style={{ fontWeight: 600, color: r.moonYoga.result.includes('⚠') ? 'var(--rose)' : 'var(--teal)', marginBottom: 2 }}>{r.moonYoga.name}</div>
                          <div style={{ color: 'var(--text-secondary)', lineHeight: 1.5 }}>{r.moonYoga.result}</div>
                        </div>
                        {/* Past/Present/Future */}
                        <div style={{ padding: '0.5rem 0.75rem', background: 'var(--surface-2)', borderRadius: 7 }}>
                          <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'none', marginBottom: 6 }}>
                            {u('ppf')} <span style={{ color: 'var(--gold)' }}>{u('ppfFrom', { ref: r.houseReference.type === 'arudha' ? 'AL' : u('udaya') })}</span>
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.3rem', fontSize: '0.68rem' }}>
                            <div style={{ padding: '0.35rem', background: 'var(--surface-3)', borderRadius: 5, textAlign: 'center' }}>
                              <div style={{ color: 'var(--text-muted)', marginBottom: 3 }}>{t('page.past')}</div>
                              <div style={{ color: 'var(--rose)', fontWeight: 600 }}>{r.pastPresentFuture.past.join(', ') || '—'}</div>
                            </div>
                            <div style={{ padding: '0.35rem', background: 'var(--surface-3)', borderRadius: 5, textAlign: 'center' }}>
                              <div style={{ color: 'var(--text-muted)', marginBottom: 3 }}>{t('page.now')}</div>
                              <div style={{ color: 'var(--teal)', fontWeight: 600 }}>{r.pastPresentFuture.present.join(', ') || '—'}</div>
                            </div>
                            <div style={{ padding: '0.35rem', background: 'var(--surface-3)', borderRadius: 5, textAlign: 'center' }}>
                              <div style={{ color: 'var(--text-muted)', marginBottom: 3 }}>{t('page.future')}</div>
                              <div style={{ color: 'var(--gold)', fontWeight: 600 }}>{r.pastPresentFuture.future.join(', ') || '—'}</div>
                            </div>
                          </div>
                        </div>
                        {/* Querist Facts (Ch12) */}
                        {r.queristFeatures.length > 0 && (
                          <div style={{ padding: '0.5rem 0.75rem', background: 'var(--surface-2)', borderRadius: 7 }}>
                            <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'none', marginBottom: 4 }}>{t('page.queristFacts')}</div>
                            <BulletList items={r.queristFeatures} />
                          </div>
                        )}
                      </div>
                    </Collapsible>

                    {/* ═ MATERIAL ANALYSIS (Ch9) + DMJ ═══════════════════════ */}
                    <Collapsible id="material" title={u('material')} icon="" accent="var(--teal)">
                      {r.subjectMaterialDetail ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.73rem' }}>
                          {r.subjectMaterialDetail.split(/(?<=[.।])\s/).map((seg, i) => seg.trim() && (
                            <div key={i} style={{ padding: '0.35rem 0.55rem', background: 'var(--surface-2)', borderRadius: 5, color: 'var(--text-secondary)' }}>{seg}</div>
                          ))}
                        </div>
                      ) : (
                        <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>{t('page.selectWhat')}</div>
                      )}
                      {/* DMJ dry/wet */}
                      <div style={{ marginTop: '0.5rem', padding: '0.4rem 0.6rem', background: 'var(--surface-2)', borderRadius: 6, fontSize: '0.72rem', color: 'var(--teal)' }}>
                        <strong>{t('page.dryWet')}</strong> {r.dryWetAnalysis}
                      </div>
                    </Collapsible>

                    {/* ═ THIEF / THEFT ANALYSIS ═══════════════════════════════ */}
                    {(category === 'who' || category === 'lost_article') && (
                      <SectionCard title={u('theft')} icon="" accent="var(--rose)">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          {/* Thief Entry */}
                          <div style={{ padding: '0.4rem 0.6rem', background: 'var(--surface-2)', borderRadius: 6, fontSize: '0.72rem' }}>
                            <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', marginBottom: 2 }}>{t('page.thiefEntry')}</div>
                            <div style={{ color: 'var(--text-secondary)' }}>{r.thiefEntry}</div>
                          </div>
                          {/* Thief profile */}
                          {r.thief && (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.3rem' }}>
                              {[
                                { k: u('thief.gender'), v: r.thief.gender }, { k: u('thief.caste'), v: r.thief.caste },
                                { k: u('thief.relation'), v: r.thief.relation }, { k: u('thief.posture'), v: r.thief.posture },
                                { k: u('thief.color'), v: r.thief.color }, { k: u('thief.location'), v: r.thief.location },
                              ].map(({ k, v }) => (
                                <div key={k} style={{ padding: '0.3rem 0.5rem', background: 'var(--surface-2)', borderRadius: 5, fontSize: '0.7rem' }}>
                                  <div style={{ fontSize: '0.57rem', color: 'var(--text-muted)' }}>{k}</div>
                                  <div style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{v}</div>
                                </div>
                              ))}
                            </div>
                          )}
                          {r.thief?.nameLetters && (
                            <div style={{ padding: '0.4rem 0.6rem', background: 'var(--gold-faint)', borderRadius: 6, border: '1px solid var(--gold-dim)', fontSize: '0.72rem' }}>
                              <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', marginBottom: 2 }}>{t('page.nameLetters')}</div>
                              <div style={{ fontWeight: 600, color: 'var(--gold)', fontSize: '0.9rem' }}>{r.thief.nameLetters}</div>
                              <div style={{ color: 'var(--text-muted)', fontSize: '0.65rem' }}>{r.thief.nameLetterExplanation}</div>
                            </div>
                          )}
                          {r.thief?.features && (
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', padding: '0.4rem 0.6rem', background: 'var(--surface-2)', borderRadius: 6 }}>
                              <strong style={{ color: 'var(--text-gold)' }}>{t('page.appearance')}</strong> {r.thief.features}
                            </div>
                          )}
                          {r.subjectNature && (
                            <div style={{ fontSize: '0.72rem', color: 'var(--teal)', padding: '0.4rem 0.6rem', background: 'var(--surface-2)', borderRadius: 6 }}>
                              <strong>{t('page.recovery')}</strong> {r.subjectNature}
                            </div>
                          )}
                        </div>
                      </SectionCard>
                    )}

                    {/* ═ HEALTH ANALYSIS [Ch13] ══════════════════════════════ */}
                    {category === 'health' && r.health && (
                      <SectionCard title={u('healthTitle')} icon="" accent="var(--amber)">
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.4rem', marginBottom: '0.5rem' }}>
                          <Chip label={u('dosha')} value={r.health.dosha} color="var(--amber)" />
                          <Chip label={u('curability')} value={r.health.curability} color={r.health.curable ? 'var(--teal)' : 'var(--rose)'} />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.72rem' }}>
                          <IndicatorRow label={u('bodySystem')} value={r.health.bodySystem} ok={null} />
                          <IndicatorRow label={u('onset')} value={r.health.dayOfStart} ok={null} />
                          <IndicatorRow label={u('carePlace')} value={r.health.placeOfDeath} ok={null} />
                          <IndicatorRow label={u('riskTheme')} value={r.health.causeOfDeath} ok={null} />
                          <IndicatorRow label={u('spiritualDir')} value={r.health.rebirthNature} ok={null} />
                        </div>
                        {r.health.deathSymptoms && r.health.extraCare && (
                          <div style={{ marginTop: '0.5rem', padding: '0.5rem 0.75rem', background: 'var(--rose)12', borderRadius: 6, border: '1px solid var(--rose)', fontSize: '0.73rem', color: 'var(--rose)' }}>
                            {r.health.deathSymptoms}
                          </div>
                        )}
                      </SectionCard>
                    )}

                    {/* ═ HOUSE QUERY [Ch15] ══════════════════════════════════ */}
                    {category === 'house_query' && r.houseQuery && (
                      <SectionCard title={u('houseQuery')} icon="" accent="var(--teal)">
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.4rem' }}>
                          {[
                            { k: u('hq.type'), v: r.houseQuery.houseType },
                            { k: u('hq.direction'), v: r.houseQuery.direction },
                            { k: u('hq.shape'), v: r.houseQuery.shape },
                            { k: u('hq.ownership'), v: r.houseQuery.ownership },
                          ].map(({ k, v }) => <Chip key={k} label={k} value={v} />)}
                        </div>
                        <div style={{ marginTop: '0.5rem', padding: '0.5rem 0.75rem', background: r.houseQuery.treasure ? 'var(--gold-faint)' : 'var(--surface-2)', borderRadius: 6, border: `1px solid ${r.houseQuery.treasure ? 'var(--gold-dim)' : 'var(--border-soft)'}`, fontWeight: 600, color: r.houseQuery.treasure ? 'var(--gold)' : 'var(--text-muted)', fontSize: '0.78rem', textAlign: 'center' }}>
                          {u('copy.treasure')}: {r.houseQuery.hasTreasure}
                        </div>
                      </SectionCard>
                    )}

                    {/* ═ SPIRIT / BAADHA [Ch19] ══════════════════════════════ */}
                    {category === 'spirit' && r.spirit && (
                      <SectionCard title={u('spiritTitle')} icon="" accent="var(--rose)">
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem', marginBottom: '0.5rem' }}>
                          <Chip label={u('spiritType')} value={r.spirit.type} color="var(--rose)" />
                          <Chip label={u('deity')} value={r.spirit.deity} color="var(--gold)" />
                        </div>
                        <div style={{ padding: '0.5rem 0.75rem', background: 'var(--teal)12', borderRadius: 6, border: '1px solid var(--teal)', fontSize: '0.73rem', color: 'var(--teal)' }}>
                          <strong>{t('page.remedy')}</strong> {r.spirit.remedy}
                        </div>
                      </SectionCard>
                    )}

                    {/* ═ MARRIAGE / INTERCOURSE [Ch18] ══════════════════════ */}
                    {(category === 'marriage' || category === 'intercourse') && r.relationship && (
                      <SectionCard title={u('relTitle')} icon="" accent="var(--gold)">
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.4rem' }}>
                          <Chip label={u('quality')} value={r.relationship.quality} color="var(--teal)" />
                          <Chip label={u('partner')} value={r.relationship.partner} />
                          <Chip label={u('nature')} value={r.relationship.nature} />
                        </div>
                      </SectionCard>
                    )}

                    {/* ═ FOOD [Ch16-17] ══════════════════════════════════════ */}
                    {category === 'food' && r.food && (
                      <SectionCard title={u('foodTitle')} icon="" accent="var(--amber)">
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.4rem' }}>
                          <Chip label={u('quality')} value={r.food.quality} color={r.food.good ? 'var(--teal)' : 'var(--rose)'} />
                          <Chip label={u('type')} value={r.food.type} />
                          <Chip label={u('taste')} value={r.food.taste} />
                        </div>
                      </SectionCard>
                    )}

                    {/* ═ PREGNANCY [Ch21] ════════════════════════════════════ */}
                    {category === 'pregnancy' && (
                      <SectionCard title={u('pregTitle')} icon="" accent="var(--rose)">
                        <BulletList items={r.details.filter((_, i) => r.detailTopics[i]?.pregnancy)} />
                      </SectionCard>
                    )}

                    {/* ═ TRAVEL [Ch14] ═══════════════════════════════════════ */}
                    {category === 'travel' && (
                      <SectionCard title={u('travelTitle')} icon="" accent="var(--teal)">
                        <BulletList items={r.details.filter((_, i) => r.detailTopics[i]?.travel)} />
                      </SectionCard>
                    )}

                    {/* ═ NAVAMSA + TRIMSAMSHA ══════════════════════════════════ */}
                    <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '0.75rem' }}>
                      {r.navamsaSignification && (
                        <SectionCard title={u('navamsa')} icon="" accent="var(--gold)">
                          <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{r.navamsaSignification}</div>
                        </SectionCard>
                      )}
                      {r.trimsamshaTopics.length > 0 && (
                        <SectionCard title={u('trimsamsha')} icon="" accent="var(--amber)">
                          <BulletList items={r.trimsamshaTopics} />
                        </SectionCard>
                      )}
                    </div>

                    {/* ═ ANIMAL QUERY [Ch11] ═════════════════════════════════ */}
                    {r.animalQuery && (
                      <SectionCard title={u('animal')} icon="" accent="var(--amber)">
                        <div style={{ fontSize: '0.8rem', color: 'var(--gold)', fontWeight: 600 }}>{r.animalQuery}</div>
                      </SectionCard>
                    )}

                    {/* ═ LAWSUIT ANALYSIS ════════════════════════════════════ */}
                    {category === 'lawsuit' && r.lawsuit && (
                      <SectionCard title={u('legal')} icon="" accent="var(--rose)">
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem', marginBottom: '0.5rem' }}>
                          <Chip label={u('yourStrength')} value={r.lawsuit.queristStrength} color={r.lawsuit.queristLevel === 'Strong' ? 'var(--teal)' : r.lawsuit.queristLevel === 'Weak' ? 'var(--rose)' : 'var(--amber)'} />
                          <Chip label={u('oppStrength')} value={r.lawsuit.opponentStrength} color={r.lawsuit.opponentLevel === 'Strong' ? 'var(--rose)' : r.lawsuit.opponentLevel === 'Weak' ? 'var(--teal)' : 'var(--amber)'} />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.73rem' }}>
                          <div style={{ padding: '0.4rem 0.6rem', background: 'var(--surface-2)', borderRadius: 6 }}>
                            <strong style={{ color: 'var(--gold)' }}>{t('page.outcome')}</strong> {r.lawsuit.outcome}
                          </div>
                          <IndicatorRow label={u('timeline')} value={r.lawsuit.timing} ok={null} />
                          <IndicatorRow label={u('keyPlanet')} value={r.lawsuit.keyPlanet} ok={null} />
                        </div>
                      </SectionCard>
                    )}

                    {/* ═ EXAM / ELECTION ANALYSIS ════════════════════════════ */}
                    {category === 'exam' && r.exam && (
                      <SectionCard title={u('exam')} icon="" accent="var(--teal)">
                        <div style={{ padding: '0.5rem 0.75rem', background: r.exam.level === 'excellent' ? 'var(--teal)12' : r.exam.level === 'good' ? 'var(--gold-faint)' : 'var(--rose)12', borderRadius: 7, border: `1px solid ${r.exam.level === 'excellent' ? 'var(--teal)' : r.exam.level === 'good' ? 'var(--gold-dim)' : 'var(--rose)'}`, marginBottom: '0.5rem', fontWeight: 600, color: r.exam.level === 'excellent' ? 'var(--teal)' : r.exam.level === 'good' ? 'var(--gold)' : 'var(--rose)', fontSize: '0.8rem' }}>
                          {r.exam.success}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.73rem' }}>
                          <IndicatorRow label={u('subjectStrength')} value={r.exam.subject} ok={null} />
                          <IndicatorRow label={u('keyStrength')} value={r.exam.keyStrength} ok={null} />
                          <IndicatorRow label={u('watchOut')} value={r.exam.weakness} ok={null} />
                          <IndicatorRow label={u('bestTiming')} value={r.exam.timing} ok={null} />
                        </div>
                      </SectionCard>
                    )}

                    {/* ═ RAHU IN ASCENDANT ════════════════════════════════════ */}
                    {r.rahuInAscendant && (
                      <SectionCard title={u('rahuAsc')} icon="" accent="var(--rose)">
                        <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{r.rahuInAscendant}</div>
                      </SectionCard>
                    )}

                    {/* ═ SCORECARD ════════════════════════════════════════════ */}
                    <Collapsible id="scorecard" title={u('scorecard', { good: r.scorecard.filter(s => s.result === 'good').length, bad: r.scorecard.filter(s => s.result === 'bad').length, n: r.scorecard.filter(s => s.weight > 0).length })} icon="" accent="var(--teal)">
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        {r.scorecard.filter(s => s.weight > 0).map((item, i) => (
                          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.4rem 0.5rem', background: 'var(--surface-2)', borderRadius: 6, border: `1px solid ${item.result === 'good' ? 'var(--teal)30' : item.result === 'bad' ? 'var(--rose)30' : 'var(--border-soft)'}` }}>
                            <span style={{ display: 'inline-flex', flexShrink: 0 }}>{item.result === 'good' ? <Check size={16} strokeWidth={1.5} color="var(--teal)" aria-hidden /> : item.result === 'bad' ? <X size={16} strokeWidth={1.5} color="var(--rose)" aria-hidden /> : <Minus size={16} strokeWidth={1.5} color="var(--gold)" aria-hidden />}</span>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: '0.72rem', fontWeight: 600, color: item.result === 'good' ? 'var(--teal)' : item.result === 'bad' ? 'var(--rose)' : 'var(--gold)' }}>{item.label}</div>
                              <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>{item.detail}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </Collapsible>

                    {/* ═ TIME STRENGTH NOTES ═══════════════════════════════════ */}
                    {r.timeStrengthNotes.length > 0 && (
                      <Collapsible id="timestrength" title={u('timeStrength')} icon="" accent="var(--amber)">
                        <BulletList items={r.timeStrengthNotes} />
                      </Collapsible>
                    )}

                    {/* ═ RULES APPLIED ═══════════════════════════════════════ */}
                    <Collapsible id="rules" title={u('rulesApplied', { n: r.rules.length })} icon="" accent="var(--teal)">
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                        {r.rules.map((rule, i) => (
                          <div key={i} style={{ display: 'flex', gap: '0.4rem', fontSize: '0.7rem', lineHeight: 1.5, padding: '0.3rem 0', borderBottom: '1px solid var(--border-soft)' }}>
                            <span style={{ color: 'var(--gold)', flexShrink: 0, fontSize: '0.65rem', marginTop: 1 }}>◆</span>
                            <span style={{ color: 'var(--text-secondary)' }}>{rule}</span>
                          </div>
                        ))}
                      </div>
                    </Collapsible>

                    {/* ═ DETAILED NOTES ══════════════════════════════════════ */}
                    <Collapsible id="details" title={u('engineDetails', { n: r.details.length })} icon="" accent="var(--text-muted)">
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        {r.details.map((d, i) => (
                          <p key={i} style={{ margin: 0, fontSize: '0.68rem', lineHeight: 1.6, borderBottom: '1px solid var(--border-soft)', paddingBottom: '0.25rem', color: 'var(--text-muted)' }}>• {d}</p>
                        ))}
                      </div>
                    </Collapsible>

                    {/* ═ REMEDIES ════════════════════════════════════════════ */}
                    {r.remedies.length > 0 && (
                      <SectionCard title={u('remedies')} icon="" accent="var(--gold)">
                        <BulletList items={r.remedies.map(rem => `${rem}`)} />
                      </SectionCard>
                    )}

                    {/* ═ COPY BUTTON ═════════════════════════════════════════ */}
                    <button
                      style={{ padding: '0.65rem 1rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text-secondary)', fontSize: '0.78rem', cursor: 'pointer', fontWeight: 600 }}
                      onClick={() => {
                        const c = (k: string) => u(`copy.${k}`)
                        const none = c('none')
                        const lines = [
                          c('head'),
                          `=`.repeat(40),
                          questionText ? `${c('question')}: "${questionText}"` : '',
                          `${c('verdict')}: ${r.headline} (${r.confidence}% ${c('confidence')})`,
                          `${c('rashmi')}: ${r.rashmiScore}`,
                          ``,
                          c('core'),
                          `${c('houseRef')}: ${r.houseReference.label}`,
                          `${u('udaya')}: ${rn(chart.lagnas.ascRashi)} · ${r.ascendantType}`,
                          arudhaLagnaRashi ? `${t('page.arudhaLagna')}: ${rn(arudhaLagnaRashi)}` : '',
                          resolvedAroodhaRashi ? `${t('page.aroodhaSparsha')}: ${rn(resolvedAroodhaRashi)}` : '',
                          `${u('signMukha')}: ${r.signType}`,
                          `${c('aroodhaUdaya')}: ${r.aroodhaUdayaRelation}`,
                          `${u('chathra')}: ${rn(r.chhatraRashi)} (${r.chhatraIsObstacle ? c('obstacle') : c('favorable')})`,
                          ``,
                          `${u('drekkana')}: ${c('lordEq')} = ${r.drekkanaAnalysis.lord.split(' [')[0]}; ${c('bodyEq')} = ${r.drekkanaAnalysis.bodyPart}`,
                          `${c('fiveElement')}: ${r.subjectElement}`,
                          `${c('signHeight')}: ${r.signHeight} | ${c('location')}: ${r.signPlace}`,
                          ``,
                          c('timing'),
                          `${r.timing.rangeMin} ${c('to')} ${r.timing.rangeMax} (${r.timing.significatorPlanet})`,
                          r.timing.description,
                          ``,
                          c('queristProfile'),
                          `${t('page.guna')}: ${r.queristGuna}`,
                          `${c('features')}: ${r.planetPhysicalFeatures}`,
                          `${t('page.moonYoga')}: ${r.moonYoga.name} — ${r.moonYoga.result}`,
                          `${c('past')}: ${r.pastPresentFuture.past.join(', ') || none}`,
                          `${c('present')}: ${r.pastPresentFuture.present.join(', ') || none}`,
                          `${c('future')}: ${r.pastPresentFuture.future.join(', ') || none}`,
                          r.queristFeatures.length ? `\n${c('queristFacts')}\n${r.queristFeatures.map(f => `• ${f}`).join('\n')}` : '',
                          r.thief ? `\n${c('thiefProfile')}\n${c('entry')}: ${r.thiefEntry}\n${u('thief.gender')}: ${r.thief.gender} | ${u('thief.caste')}: ${r.thief.caste} | ${c('nameLetters')}: ${r.thief.nameLetters}` : '',
                          r.health ? `\n${c('health')}\n${u('dosha')}: ${r.health.dosha} | ${c('body')}: ${r.health.bodySystem} | ${u('curability')}: ${r.health.curability}` : '',
                          r.houseQuery ? `\n${c('house')}\n${r.houseQuery.houseType} | ${r.houseQuery.direction} | ${c('treasure')}: ${r.houseQuery.hasTreasure}` : '',
                          r.spirit ? `\n${c('spirit')}\n${u('type')}: ${r.spirit.type} | ${u('deity')}: ${r.spirit.deity} | ${t('page.remedy')} ${r.spirit.remedy}` : '',
                          r.subjectMaterialDetail ? `\n${c('material')}\n${r.subjectMaterialDetail}` : '',
                          `\n${c('rules')}\n${r.rules.map(rule => `• ${rule}`).join('\n')}`,
                          r.remedies.length ? `\n${c('remedies')}\n${r.remedies.map(rem => `• ${rem}`).join('\n')}` : '',
                        ].filter(Boolean).join('\n')
                        navigator.clipboard.writeText(lines)
                      }}>
                      {u('copyBtn')}
                    </button>
                  </>
                )
              })()}
    </>
  )
}
