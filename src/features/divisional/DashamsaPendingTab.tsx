'use client'
// Tab of the D10 workspace. Reads what it needs from useDashamsaWorkspace().
import { cn } from '@/lib/ui/cn'
import { vargaStyles as styles } from '@/features/divisional/varga/VargaShell'
import { TAB_ICON, Section } from './dashamsaShared'
import type { DashamsaWorkspaceState } from './useDashamsaWorkspace'
import type { DashamsaView } from './dashamsaView'

/** D10 Pending tab. */
export function DashamsaPendingTab({ s, r }: { s: DashamsaWorkspaceState; r: DashamsaView; analysis: NonNullable<DashamsaWorkspaceState['analysis']>; practical: NonNullable<DashamsaWorkspaceState['practical']> }) {
  const { t, tab } = s
  const { pending } = r
  return (
    <>
      {tab === 'pending' && (
        <>
          <Section Icon={TAB_ICON.pending} title={t('pendingAxis')}>
            <p className={styles.leadText}>
              {pending.axisRule}
            </p>
            {pending.items.length === 0 ? (
              <p className={styles.heroSub}>{t('noPendingPlanets')}</p>
            ) : (
              <div className={styles.insightGrid}>
                {pending.items.map((item) => (
                  <article key={`${item.planetId}-${item.house}`} className={cn(styles.insightCard, styles.insightCaution)}>
                    <h4 className={styles.insightTitle}>
                      {item.planetName} · H{item.house} ({item.rashiName})
                    </h4>
                    <p className={styles.insightText}>{item.pendingTheme}</p>
                    <p style={{ margin: '0.5rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                      {t('dana', { text: item.charity })}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </Section>

          <Section title={t('capricornGrind')}>
            <article className={cn(styles.insightCard, pending.capricornHardWork.active ? styles.insightCaution : styles.insightInfo)}>
              <h4 className={styles.insightTitle}>{pending.capricornHardWork.headline}</h4>
              <p className={styles.insightText}>{pending.capricornHardWork.text}</p>
              {pending.capricornHardWork.notes.length > 0 && (
                <ul style={{ margin: '0.6rem 0 0', paddingLeft: '1.1rem', fontSize: 'var(--text-xs)', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  {pending.capricornHardWork.notes.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              )}
            </article>
          </Section>

          <Section title={t('clinicalFlags')}>
            <div className={styles.insightGrid}>
              {pending.flags.map((f) => (
                <article
                  key={f.id}
                  className={cn(
                    styles.insightCard,
                    f.matched
                      ? (f.severity === 'challenging' ? styles.insightCaution : styles.insightHighlight)
                      : styles.insightInfo,
                  )}
                >
                  <h4 className={styles.insightTitle}>
                    {f.title}
                    {f.matched
                      ? <span className={cn(styles.pill, styles.pillVg)} style={{ marginLeft: 8 }}>{t('hit')}</span>
                      : <span className={styles.pill} style={{ marginLeft: 8 }}>{t('quiet')}</span>}
                  </h4>
                  <p className={styles.insightText}>{f.detail}</p>
                </article>
              ))}
            </div>
          </Section>

          <Section title={t('remedies')}>
            <div className={styles.insightGrid}>
              {pending.remedies.map((r) => (
                <article key={r.id} className={cn(styles.insightCard, styles.insightInfo)}>
                  <h4 className={styles.insightTitle}>{r.title}</h4>
                  <p style={{ margin: '0 0 0.35rem', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                    {t('when', { text: r.when })}
                  </p>
                  <p className={styles.insightText}>{r.action}</p>
                </article>
              ))}
            </div>
          </Section>

          <Section title={t('methodology')}>
            <ol style={{ margin: 0, paddingLeft: '1.2rem', color: 'var(--text-secondary)', fontSize: 'var(--text-sm)', lineHeight: 1.55 }}>
              {pending.methodSteps.map((s) => (
                <li key={s} style={{ marginBottom: 6 }}>{s}</li>
              ))}
            </ol>
          </Section>
        </>
      )}
    </>
  )
}
