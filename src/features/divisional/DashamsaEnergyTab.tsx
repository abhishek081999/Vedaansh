'use client'
// Tab of the D10 workspace. Reads what it needs from useDashamsaWorkspace().
import { cn } from '@/lib/ui/cn'
import { vargaStyles as styles, insightClass, toneClass, VargaSignalBalance, VargaInsightGrid } from '@/features/divisional/varga/VargaShell'
import { TAB_ICON, dignityPill, Section } from './dashamsaShared'
import type { DashamsaWorkspaceState } from './useDashamsaWorkspace'
import type { DashamsaView } from './dashamsaView'

/** D10 Energy tab. */
export function DashamsaEnergyTab({ s, r, analysis }: { s: DashamsaWorkspaceState; r: DashamsaView; analysis: NonNullable<DashamsaWorkspaceState['analysis']>; practical: NonNullable<DashamsaWorkspaceState['practical']> }) {
  const { t, c, tab } = s
  const { dasha } = r
  return (
    <>
      {tab === 'energy' && (
        <>
          <Section Icon={TAB_ICON.energy} title={t('energyTitle')}>
            <p className={styles.leadText}>
              {analysis.d10LagnaTheme}
            </p>
            <VargaSignalBalance kinds={analysis.insights.map((i) => i.kind)} />
          <VargaInsightGrid insights={analysis.insights} />
          </Section>

          <Section title={t('protocolTitle')}>
            <ol style={{ margin: '0 0 1rem', paddingLeft: '1.2rem', color: 'var(--text-secondary)', fontSize: 'var(--text-sm)', lineHeight: 1.55 }}>
              {analysis.advanced.protocol.map((step) => (
                <li key={step} style={{ marginBottom: 6 }}>{step}</li>
              ))}
            </ol>
            <div className={styles.insightGrid}>
              <article className={cn(styles.insightCard, styles.insightHighlight)}>
                <h4 className={styles.insightTitle}>{t('lagnaDigpala')}</h4>
                <p className={styles.insightText}>{analysis.advanced.lagnaDigpalaReading}</p>
              </article>
              <article className={cn(styles.insightCard, styles.insightHighlight)}>
                <h4 className={styles.insightTitle}>{t('tenthDigpala')}</h4>
                <p className={styles.insightText}>{analysis.advanced.tenthLordDigpalaReading}</p>
              </article>
              <article className={cn(styles.insightCard, styles.insightHighlight)}>
                <h4 className={styles.insightTitle}>{t('eleventhAwards')}</h4>
                <p className={styles.insightText}>{analysis.advanced.eleventhLordReading}</p>
              </article>
              <article className={cn(styles.insightCard, styles.insightInfo)}>
                <h4 className={styles.insightTitle}>{t('creationVsFame')}</h4>
                <p className={styles.insightText}>{analysis.advanced.creationVsFame}</p>
              </article>
            </div>
          </Section>

          <Section title={t('mappingTitle')}>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>{t('thPlanet')}</th>
                    <th>{t('thD1')}</th>
                    <th>{t('thPart')}</th>
                    <th>{t('thD10')}</th>
                    <th>{t('thDigpala')}</th>
                    <th>{t('thHouse')}</th>
                    <th>{t('thDignity')}</th>
                  </tr>
                </thead>
                <tbody>
                  {analysis.planets.map((p) => (
                    <tr key={p.id}>
                      <td className={styles.planetCell}>{p.name}</td>
                      <td>{p.d1RashiShort} · H{p.d1House}</td>
                      <td>{p.partInSign}/10</td>
                      <td><strong>{p.d10RashiShort}</strong></td>
                      <td>{p.digpala.name}</td>
                      <td>H{p.d10House}</td>
                      <td>
                        <span className={cn(styles.pill, dignityPill(p.d10Dignity))}>
                          {c.dignity(p.d10Dignity)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <Section title={t('directionBlock')}>
            <div className={styles.insightGrid}>
              <article className={cn(styles.insightCard, styles.insightHighlight)}>
                <h4 className={styles.insightTitle}>{t('direction')}</h4>
                <p className={styles.insightText}>
                  <strong>{analysis.direction.compass}</strong> — {analysis.direction.advice}
                </p>
              </article>
              <article className={cn(styles.insightCard, styles.insightInfo)}>
                <h4 className={styles.insightTitle}>{analysis.profession.headline}</h4>
                <p className={styles.insightText}>{analysis.profession.respectPath}</p>
                <p style={{ margin: '0.4rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                  {analysis.profession.fields.slice(0, 5).join(' · ')}
                </p>
              </article>
              <article className={cn(styles.insightCard, insightClass(analysis.ethics.tone === 'challenging' ? 'caution' : 'info'))}>
                <h4 className={styles.insightTitle}>{analysis.ethics.headline}</h4>
                <p className={styles.insightText}>{analysis.ethics.text}</p>
              </article>
              {analysis.keyLords.map((k) => (
                <article key={k.role} className={cn(styles.insightCard, styles.insightHighlight)}>
                  <h4 className={styles.insightTitle}>{k.role}</h4>
                  <p className={styles.insightText}>
                    <strong>{k.name}</strong> · {k.d10RashiName} H{k.d10House} · {k.digpalaName}
                  </p>
                  <p className={styles.insightText} style={{ marginTop: 6 }}>{k.note}</p>
                </article>
              ))}
            </div>
          </Section>

          <Section title={t('dashaTitle')}>
            {dasha ? (
              <>
                <p className={styles.heroSub} style={{ marginBottom: '0.5rem' }}>{dasha.careerWindow}</p>
                <p className={styles.heroSub} style={{ marginBottom: '0.85rem' }}>{dasha.fameWindow}</p>
                <div className={styles.insightGrid}>
                  {dasha.lords.map((l) => (
                    <article key={`${l.level}-${l.lord}`} className={cn(styles.insightCard, styles.insightInfo)}>
                      <h4 className={styles.insightTitle}>
                        {l.levelLabel} · {l.lordName}
                        <span className={cn(styles.pill, toneClass(l.tone))} style={{ marginLeft: 8 }}>{c.tone(l.tone)}</span>
                      </h4>
                      <p className={styles.insightText}>{l.note}</p>
                    </article>
                  ))}
                </div>
              </>
            ) : (
              <p className={styles.heroSub}>{t('noDasha')}</p>
            )}
          </Section>
        </>
      )}
    </>
  )
}
