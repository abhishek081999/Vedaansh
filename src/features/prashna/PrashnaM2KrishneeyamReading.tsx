'use client'
// Region of the Prashna M2 workspace. Reads what it needs from usePrashnaM2().
import { GRAHA_HI } from '@/i18n/jyotish'
import { Check, Minus, X } from 'lucide-react'
import { CATEGORY_ICONS, Chip, SectionCard, BulletList, IndicatorRow } from './prashnaM2Shared'
import type { PrashnaM2State } from './usePrashnaM2'
import { cn } from '@/lib/ui/cn'
import styles from './PrashnaM2KrishneeyamReading.module.css'

/** Krishneeyam reading for the frozen chart. */
export function PrashnaM2KrishneeyamReading({ s, chart }: { s: PrashnaM2State; chart: NonNullable<PrashnaM2State['chart']> }) {
  const { t, u, hi, rn, goldTag, isMobile, mode, category, questionText, arudhaLagnaRashi, resolvedAroodhaRashi, krishneeyamResult, verdictColor, Collapsible } = s
  const resultColor = (res: string) => (res === 'good' ? styles.cTeal : res === 'bad' ? styles.cRose : styles.cGold)
  return (
    <>
      {mode === 'krishneeyam' && krishneeyamResult && (() => {
                const r = krishneeyamResult
                return (
                  <>
                    {/* ═ VERDICT BANNER ═════════════════════════════════════ */}
                    <div className={styles.verdict} style={{ borderColor: verdictColor, background: `${verdictColor}0d` }}>
                      <div className={styles.verdictStripe} style={{ background: `linear-gradient(90deg, ${verdictColor}, ${verdictColor}60)` }} />
                      <div className={styles.verdictBody}>
                        <div className={styles.verdictHead}>
                          <div className={styles.grow}>
                            <div className={styles.oracle} style={{ color: verdictColor }}>
                              {u('oracle', { cat: `${CATEGORY_ICONS[category]} ${t(`category.${category}`)}` })}
                            </div>
                            <h2 className={cn(styles.headline, isMobile && styles.headlineMobile)} style={{ color: verdictColor }}>
                              {r.headline}
                            </h2>
                            {questionText && <p className={styles.question}>&quot;{questionText}&quot;</p>}
                          </div>
                          <div className={styles.verdictSide}>
                            <div className={styles.verdictWord} style={{ color: verdictColor }}>{r.verdict}</div>
                            <div className={styles.verdictCaption}>{t('page.verdict')}</div>
                          </div>
                        </div>

                        {/* Confidence meter */}
                        <div className={styles.meterRow}>
                          <div className={styles.meterTrack}>
                            <div className={cn(styles.meterFill, styles.meterFillAnimated)} style={{ width: `${r.confidence}%`, background: `linear-gradient(90deg, ${verdictColor}80, ${verdictColor})` }} />
                          </div>
                          <span className={styles.meterValue} style={{ color: verdictColor }}>{t('page.confidence', { n: r.confidence })}</span>
                        </div>

                        {/* Rashmi Score */}
                        <div className={styles.meterRow}>
                          <div className={cn(styles.meterTrack, styles.meterTrackThin)}>
                            <div className={cn(styles.meterFill, styles.rashmiFill)} style={{ width: `${Math.min(100, r.rashmiScore / 25)}%` }} />
                          </div>
                          <span className={styles.rashmiValue}>{u('rashmi', { n: r.rashmiScore })}</span>
                        </div>
                      </div>
                    </div>

                    {/* House reference banner */}
                    <div className={styles.refBar}>
                      <span className={styles.refLabel}>{t('page.reading')}</span>
                      <span className={styles.refValue}>{r.houseReference.label}</span>
                      <span className={styles.refDot}>·</span>
                      <span className={styles.refSigns}>
                        {u('udayaShort', { sign: rn(chart.lagnas.ascRashi) })}
                        {arudhaLagnaRashi ? u('alShort', { sign: rn(arudhaLagnaRashi) }) : ''}
                        {resolvedAroodhaRashi ? u('sparshaShort', { sign: rn(resolvedAroodhaRashi) }) : ''}
                      </span>
                    </div>

                    {/* ═ CORE INDICATORS GRID ══════════════════════════════ */}
                    <SectionCard title={u('coreTitle', { ref: r.houseReference.type === 'arudha' ? t('page.arudha') : t('page.udaya') })} icon="" accent="var(--teal)">
                      <p className={styles.coreNote}>
                        {u.rich('computedFrom', { ...goldTag, sign: rn(r.coreLagnaRashi), suffix: r.houseReference.type === 'arudha' ? u('alSuffix') : u('risingSuffix') })}
                      </p>
                      <div className={cn(styles.grid2, styles.spaced)}>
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
                        <div className={cn(styles.note, styles.cGold)}>
                          <strong>{t('page.mushti')}</strong> {r.bodyTouchResult}
                        </div>
                      )}
                      {r.planetInAscendantEffect && (
                        <div className={cn(styles.note, styles.noteTight, styles.cSoft)}>
                          <strong>{t('page.planetInAsc')}</strong> {r.planetInAscendantEffect}
                        </div>
                      )}
                    </SectionCard>

                    {/* Planet houses from selected reference */}
                    <SectionCard title={u('housesFrom', { ref: r.houseReference.type === 'arudha' ? u('fromAl') : u('fromUdaya') })} icon="" accent="var(--gold)">
                      <div className={styles.planetGrid}>
                        {r.planetHousesFromReference.map(ph => (
                          <div key={ph.id} className={styles.planetCell}>
                            <span className={cn(styles.cGold, styles.bold)}>{hi ? GRAHA_HI[ph.id as keyof typeof GRAHA_HI] ?? ph.name : ph.name}</span>
                            <span className={styles.cMuted}>H{ph.house}</span>
                          </div>
                        ))}
                      </div>
                    </SectionCard>

                    {/* ═ DREKKANA + ELEMENTS 2-col ══════════════════════════ */}
                    <div className={cn(styles.twoCol, isMobile && styles.twoColMobile)}>
                      {/* Drekkana */}
                      <SectionCard title={u('drekkana')} icon="" accent="var(--teal)">
                        <div className={styles.drekNote}>{t('page.krishneeyamNote')}</div>
                        <div className={styles.drekLord}>{u('lord', { lord: r.drekkanaAnalysis.lord.split(' [')[0] ?? '' })}</div>
                        <div className={cn(styles.stack, styles.drekList)}>
                          <div>{t('page.bodyPart')} <strong className={styles.cAccent}>{r.drekkanaAnalysis.bodyPart}</strong></div>
                          <div className={styles.cMuted}>{u('right', { v: r.drekkanaAnalysis.rightSide })}</div>
                          <div className={styles.cMuted}>{u('left', { v: r.drekkanaAnalysis.leftSide })}</div>
                          <div className={styles.cMuted}>{u('seventh', { v: r.drekkanaAnalysis.seventhSign })}</div>
                        </div>
                      </SectionCard>

                      {/* Five Elements + Height + Place */}
                      <SectionCard title={u('element')} icon="" accent="var(--amber)">
                        <div className={cn(styles.stack, styles.elemList)}>
                          <div className={styles.elemBox}>
                            <span className={styles.elemLabel}>{t('page.fiveElement')}</span>
                            <div className={cn(styles.cAccent, styles.bold)}>{r.subjectElement}</div>
                          </div>
                          <div className={styles.elemBox}>
                            <span className={styles.elemLabel}>{t('page.signHeight')}</span>
                            <div className={cn(styles.cGold, styles.bold)}>{r.signHeight}</div>
                          </div>
                          <div className={styles.elemBox}>
                            <span className={styles.elemLabel}>{t('page.locationCh')}</span>
                            <div className={cn(styles.cTeal, styles.bold)}>{r.signPlace}</div>
                          </div>
                        </div>
                      </SectionCard>
                    </div>

                    {/* ═ TIMING ══════════════════════════════════════════════ */}
                    <SectionCard title={u('timingTitle')} icon="" accent="var(--amber)">
                      <div className={cn(styles.grid3, styles.spaced)}>
                        <div className={styles.timingCell}>
                          <div className={styles.timingLabel}>{t('page.earliest')}</div>
                          <div className={cn(styles.timingValue, styles.cTeal)}>{r.timing.rangeMin}</div>
                        </div>
                        <div className={styles.timingCell}>
                          <div className={styles.timingLabel}>{t('page.significator')}</div>
                          <div className={cn(styles.timingValue, styles.cGold)}>{r.timing.significatorPlanet}</div>
                          <div className={styles.timingSub}>{t('page.planet')}</div>
                        </div>
                        <div className={styles.timingCell}>
                          <div className={styles.timingLabel}>{t('page.latest')}</div>
                          <div className={cn(styles.timingValue, styles.cRose)}>{r.timing.rangeMax}</div>
                        </div>
                      </div>
                      <div className={styles.timingDesc}>{r.timing.description}</div>
                    </SectionCard>

                    {/* ═ QUERIST PROFILE + MOON YOGA + PAST/PRESENT/FUTURE ══ */}
                    <Collapsible id="querist" title={u('querist')} icon="" accent="var(--rose)">
                      <div className={cn(styles.stack, styles.queristStack)}>
                        {/* Guna */}
                        <div className={cn(styles.qBox, styles.fs73)}>
                          <div className={styles.qLabel}>{t('page.guna')}</div>
                          <div className={cn(styles.cGold, styles.bold)}>{r.queristGuna}</div>
                        </div>
                        {/* Physical Features */}
                        <div className={cn(styles.qBox, styles.fs72)}>
                          <div className={styles.qLabel}>{t('page.features')}</div>
                          <div className={styles.qText}>{r.planetPhysicalFeatures}</div>
                        </div>
                        {/* Moon Yoga */}
                        <div className={cn(styles.qBox, styles.fs73)}>
                          <div className={styles.qLabel}>{t('page.moonYoga')}</div>
                          <div className={cn(styles.moonYoga, r.moonYoga.result.includes('⚠') ? styles.cRose : styles.cTeal)}>{r.moonYoga.name}</div>
                          <div className={styles.qText}>{r.moonYoga.result}</div>
                        </div>
                        {/* Past/Present/Future */}
                        <div className={styles.qBox}>
                          <div className={cn(styles.qLabel, styles.qLabelPpf)}>
                            {u('ppf')} <span className={styles.cGold}>{u('ppfFrom', { ref: r.houseReference.type === 'arudha' ? 'AL' : u('udaya') })}</span>
                          </div>
                          <div className={styles.ppfGrid}>
                            <div className={styles.ppfCell}>
                              <div className={styles.ppfLabel}>{t('page.past')}</div>
                              <div className={cn(styles.cRose, styles.bold)}>{r.pastPresentFuture.past.join(', ') || '—'}</div>
                            </div>
                            <div className={styles.ppfCell}>
                              <div className={styles.ppfLabel}>{t('page.now')}</div>
                              <div className={cn(styles.cTeal, styles.bold)}>{r.pastPresentFuture.present.join(', ') || '—'}</div>
                            </div>
                            <div className={styles.ppfCell}>
                              <div className={styles.ppfLabel}>{t('page.future')}</div>
                              <div className={cn(styles.cGold, styles.bold)}>{r.pastPresentFuture.future.join(', ') || '—'}</div>
                            </div>
                          </div>
                        </div>
                        {/* Querist Facts (Ch12) */}
                        {r.queristFeatures.length > 0 && (
                          <div className={styles.qBox}>
                            <div className={cn(styles.qLabel, styles.qLabelFacts)}>{t('page.queristFacts')}</div>
                            <BulletList items={r.queristFeatures} />
                          </div>
                        )}
                      </div>
                    </Collapsible>

                    {/* ═ MATERIAL ANALYSIS (Ch9) + DMJ ═══════════════════════ */}
                    <Collapsible id="material" title={u('material')} icon="" accent="var(--teal)">
                      {r.subjectMaterialDetail ? (
                        <div className={cn(styles.stack, styles.materialList)}>
                          {r.subjectMaterialDetail.split(/(?<=[.।])\s/).map((seg, i) => seg.trim() && (
                            <div key={i} className={styles.materialSeg}>{seg}</div>
                          ))}
                        </div>
                      ) : (
                        <div className={styles.emptyMsg}>{t('page.selectWhat')}</div>
                      )}
                      {/* DMJ dry/wet */}
                      <div className={cn(styles.note, styles.cTeal)}>
                        <strong>{t('page.dryWet')}</strong> {r.dryWetAnalysis}
                      </div>
                    </Collapsible>

                    {/* ═ THIEF / THEFT ANALYSIS ═══════════════════════════════ */}
                    {(category === 'who' || category === 'lost_article') && (
                      <SectionCard title={u('theft')} icon="" accent="var(--rose)">
                        <div className={cn(styles.stack, styles.theftStack)}>
                          {/* Thief Entry */}
                          <div className={cn(styles.box6, styles.fs72)}>
                            <div className={styles.theftLabel}>{t('page.thiefEntry')}</div>
                            <div className={styles.cSoft}>{r.thiefEntry}</div>
                          </div>
                          {/* Thief profile */}
                          {r.thief && (
                            <div className={styles.thiefGrid}>
                              {[
                                { k: u('thief.gender'), v: r.thief.gender }, { k: u('thief.caste'), v: r.thief.caste },
                                { k: u('thief.relation'), v: r.thief.relation }, { k: u('thief.posture'), v: r.thief.posture },
                                { k: u('thief.color'), v: r.thief.color }, { k: u('thief.location'), v: r.thief.location },
                              ].map(({ k, v }) => (
                                <div key={k} className={styles.thiefCell}>
                                  <div className={styles.thiefKey}>{k}</div>
                                  <div className={styles.thiefVal}>{v}</div>
                                </div>
                              ))}
                            </div>
                          )}
                          {r.thief?.nameLetters && (
                            <div className={styles.nameBox}>
                              <div className={styles.theftLabel}>{t('page.nameLetters')}</div>
                              <div className={styles.nameLetters}>{r.thief.nameLetters}</div>
                              <div className={styles.nameExplain}>{r.thief.nameLetterExplanation}</div>
                            </div>
                          )}
                          {r.thief?.features && (
                            <div className={cn(styles.box6, styles.fs72, styles.cSoft)}>
                              <strong className={styles.cTextGold}>{t('page.appearance')}</strong> {r.thief.features}
                            </div>
                          )}
                          {r.subjectNature && (
                            <div className={cn(styles.box6, styles.fs72, styles.cTeal)}>
                              <strong>{t('page.recovery')}</strong> {r.subjectNature}
                            </div>
                          )}
                        </div>
                      </SectionCard>
                    )}

                    {/* ═ HEALTH ANALYSIS [Ch13] ══════════════════════════════ */}
                    {category === 'health' && r.health && (
                      <SectionCard title={u('healthTitle')} icon="" accent="var(--amber)">
                        <div className={cn(styles.grid2, styles.spaced)}>
                          <Chip label={u('dosha')} value={r.health.dosha} color="var(--amber)" />
                          <Chip label={u('curability')} value={r.health.curability} color={r.health.curable ? 'var(--teal)' : 'var(--rose)'} />
                        </div>
                        <div className={styles.indicatorStack}>
                          <IndicatorRow label={u('bodySystem')} value={r.health.bodySystem} ok={null} />
                          <IndicatorRow label={u('onset')} value={r.health.dayOfStart} ok={null} />
                          <IndicatorRow label={u('carePlace')} value={r.health.placeOfDeath} ok={null} />
                          <IndicatorRow label={u('riskTheme')} value={r.health.causeOfDeath} ok={null} />
                          <IndicatorRow label={u('spiritualDir')} value={r.health.rebirthNature} ok={null} />
                        </div>
                        {r.health.deathSymptoms && r.health.extraCare && (
                          <div className={styles.alertBox}>
                            {r.health.deathSymptoms}
                          </div>
                        )}
                      </SectionCard>
                    )}

                    {/* ═ HOUSE QUERY [Ch15] ══════════════════════════════════ */}
                    {category === 'house_query' && r.houseQuery && (
                      <SectionCard title={u('houseQuery')} icon="" accent="var(--teal)">
                        <div className={styles.grid2}>
                          {[
                            { k: u('hq.type'), v: r.houseQuery.houseType },
                            { k: u('hq.direction'), v: r.houseQuery.direction },
                            { k: u('hq.shape'), v: r.houseQuery.shape },
                            { k: u('hq.ownership'), v: r.houseQuery.ownership },
                          ].map(({ k, v }) => <Chip key={k} label={k} value={v} />)}
                        </div>
                        <div className={cn(styles.treasure, r.houseQuery.treasure && styles.treasureOn)}>
                          {u('copy.treasure')}: {r.houseQuery.hasTreasure}
                        </div>
                      </SectionCard>
                    )}

                    {/* ═ SPIRIT / BAADHA [Ch19] ══════════════════════════════ */}
                    {category === 'spirit' && r.spirit && (
                      <SectionCard title={u('spiritTitle')} icon="" accent="var(--rose)">
                        <div className={cn(styles.grid2, styles.spaced)}>
                          <Chip label={u('spiritType')} value={r.spirit.type} color="var(--rose)" />
                          <Chip label={u('deity')} value={r.spirit.deity} color="var(--gold)" />
                        </div>
                        <div className={styles.remedyBox}>
                          <strong>{t('page.remedy')}</strong> {r.spirit.remedy}
                        </div>
                      </SectionCard>
                    )}

                    {/* ═ MARRIAGE / INTERCOURSE [Ch18] ══════════════════════ */}
                    {(category === 'marriage' || category === 'intercourse') && r.relationship && (
                      <SectionCard title={u('relTitle')} icon="" accent="var(--gold)">
                        <div className={styles.grid3}>
                          <Chip label={u('quality')} value={r.relationship.quality} color="var(--teal)" />
                          <Chip label={u('partner')} value={r.relationship.partner} />
                          <Chip label={u('nature')} value={r.relationship.nature} />
                        </div>
                      </SectionCard>
                    )}

                    {/* ═ FOOD [Ch16-17] ══════════════════════════════════════ */}
                    {category === 'food' && r.food && (
                      <SectionCard title={u('foodTitle')} icon="" accent="var(--amber)">
                        <div className={styles.grid3}>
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
                    <div className={cn(styles.twoCol, isMobile && styles.twoColMobile)}>
                      {r.navamsaSignification && (
                        <SectionCard title={u('navamsa')} icon="" accent="var(--gold)">
                          <div className={styles.prose}>{r.navamsaSignification}</div>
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
                        <div className={styles.animal}>{r.animalQuery}</div>
                      </SectionCard>
                    )}

                    {/* ═ LAWSUIT ANALYSIS ════════════════════════════════════ */}
                    {category === 'lawsuit' && r.lawsuit && (
                      <SectionCard title={u('legal')} icon="" accent="var(--rose)">
                        <div className={cn(styles.grid2, styles.spaced)}>
                          <Chip label={u('yourStrength')} value={r.lawsuit.queristStrength} color={r.lawsuit.queristLevel === 'Strong' ? 'var(--teal)' : r.lawsuit.queristLevel === 'Weak' ? 'var(--rose)' : 'var(--amber)'} />
                          <Chip label={u('oppStrength')} value={r.lawsuit.opponentStrength} color={r.lawsuit.opponentLevel === 'Strong' ? 'var(--rose)' : r.lawsuit.opponentLevel === 'Weak' ? 'var(--teal)' : 'var(--amber)'} />
                        </div>
                        <div className={cn(styles.indicatorStack, styles.indicatorStackLarge)}>
                          <div className={styles.box6}>
                            <strong className={styles.cGold}>{t('page.outcome')}</strong> {r.lawsuit.outcome}
                          </div>
                          <IndicatorRow label={u('timeline')} value={r.lawsuit.timing} ok={null} />
                          <IndicatorRow label={u('keyPlanet')} value={r.lawsuit.keyPlanet} ok={null} />
                        </div>
                      </SectionCard>
                    )}

                    {/* ═ EXAM / ELECTION ANALYSIS ════════════════════════════ */}
                    {category === 'exam' && r.exam && (
                      <SectionCard title={u('exam')} icon="" accent="var(--teal)">
                        <div className={cn(styles.examBox, r.exam.level === 'excellent' && styles.examExcellent, r.exam.level === 'good' && styles.examGood)}>
                          {r.exam.success}
                        </div>
                        <div className={cn(styles.indicatorStack, styles.indicatorStackLarge)}>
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
                        <div className={styles.prose}>{r.rahuInAscendant}</div>
                      </SectionCard>
                    )}

                    {/* ═ SCORECARD ════════════════════════════════════════════ */}
                    <Collapsible id="scorecard" title={u('scorecard', { good: r.scorecard.filter(s => s.result === 'good').length, bad: r.scorecard.filter(s => s.result === 'bad').length, n: r.scorecard.filter(s => s.weight > 0).length })} icon="" accent="var(--teal)">
                      <div className={cn(styles.stack, styles.scoreList)}>
                        {r.scorecard.filter(s => s.weight > 0).map((item, i) => (
                          <div key={i} className={cn(styles.scoreRow, item.result === 'good' && styles.scoreRowGood, item.result === 'bad' && styles.scoreRowBad)}>
                            <span className={styles.scoreIcon}>{item.result === 'good' ? <Check size={16} strokeWidth={1.5} color="var(--teal)" aria-hidden /> : item.result === 'bad' ? <X size={16} strokeWidth={1.5} color="var(--rose)" aria-hidden /> : <Minus size={16} strokeWidth={1.5} color="var(--gold)" aria-hidden />}</span>
                            <div className={styles.scoreBody}>
                              <div className={cn(styles.scoreLabel, resultColor(item.result))}>{item.label}</div>
                              <div className={styles.scoreDetail}>{item.detail}</div>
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
                      <div className={cn(styles.stack, styles.ruleList)}>
                        {r.rules.map((rule, i) => (
                          <div key={i} className={styles.rule}>
                            <span className={styles.ruleMark}>◆</span>
                            <span className={styles.cSoft}>{rule}</span>
                          </div>
                        ))}
                      </div>
                    </Collapsible>

                    {/* ═ DETAILED NOTES ══════════════════════════════════════ */}
                    <Collapsible id="details" title={u('engineDetails', { n: r.details.length })} icon="" accent="var(--text-muted)">
                      <div className={cn(styles.stack, styles.scoreList)}>
                        {r.details.map((d, i) => (
                          <p key={i} className={styles.detail}>• {d}</p>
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
                      className={styles.copyBtn}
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
