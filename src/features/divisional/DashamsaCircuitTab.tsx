'use client'
// Tab of the D10 workspace. Reads what it needs from useDashamsaWorkspace().
import { cn } from '@/lib/ui/cn'
import { vargaStyles as styles, toneClass } from '@/features/divisional/varga/VargaShell'
import { TAB_ICON, Section } from './dashamsaShared'
import type { DashamsaWorkspaceState } from './useDashamsaWorkspace'
import type { DashamsaView } from './dashamsaView'

/** D10 Circuit tab. */
export function DashamsaCircuitTab({ s, r }: { s: DashamsaWorkspaceState; r: DashamsaView; analysis: NonNullable<DashamsaWorkspaceState['analysis']>; practical: NonNullable<DashamsaWorkspaceState['practical']> }) {
  const { t, tab } = s
  const { circuit } = r
  return (
    <>
      {tab === 'circuit' && (
        <>
          <Section Icon={TAB_ICON.circuit} title={t('circuitTitle')}>
            <p className={styles.leadText}>
              {circuit.framing}
            </p>
            <ol style={{ margin: '0 0 0.85rem', paddingLeft: '1.2rem', color: 'var(--text-secondary)', fontSize: 'var(--text-sm)', lineHeight: 1.55 }}>
              {circuit.sequence.map((s) => (
                <li key={s} style={{ marginBottom: 4 }}>{s}</li>
              ))}
            </ol>
            <article className={cn(styles.insightCard, circuit.syncVerdict.synced ? styles.insightHighlight : styles.insightCaution)}>
              <h4 className={styles.insightTitle}>
                {circuit.syncVerdict.theme}
                {circuit.syncVerdict.synced
                  ? <span className={cn(styles.pill, styles.pillVg)} style={{ marginLeft: 8 }}>{t('synced')}</span>
                  : <span className={styles.pill} style={{ marginLeft: 8 }}>{t('mixed')}</span>}
              </h4>
              <p className={styles.insightText}>{circuit.syncVerdict.detail}</p>
            </article>
          </Section>

          <Section title={t('layerStack')}>
            <div className={styles.insightGrid}>
              {circuit.layers.map((layer) => (
                <article
                  key={layer.code}
                  className={cn(styles.insightCard, layer.available ? styles.insightInfo : styles.insightCaution)}
                >
                  <h4 className={styles.insightTitle}>
                    {layer.title}
                    {!layer.available && <span className={styles.pill} style={{ marginLeft: 8 }}>{t('missing')}</span>}
                  </h4>
                  <p style={{ margin: '0 0 0.35rem', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                    {layer.represents}
                    {layer.lagnaName && ` · Lagna ${layer.lagnaName}`}
                    {layer.lagnaOccupants.length > 0 && ` · ${layer.lagnaOccupants.join(', ')}`}
                  </p>
                  {layer.dashaNotes.map((n, i) => (
                    <p key={`${layer.code}-${n.id}-${i}`} className={styles.insightText} style={{ marginTop: 6 }}>
                      <span className={cn(styles.pill, toneClass(n.tone) === styles.toneChallenging ? styles.pillWeak : undefined)} style={{ marginRight: 6 }}>
                        {n.title}
                      </span>
                      {n.text}
                    </p>
                  ))}
                  {layer.staticNotes.map((n, i) => (
                    <p key={`${layer.code}-static-${n.id}-${i}`} className={styles.insightText} style={{ marginTop: 6, color: 'var(--text-secondary)' }}>
                      {n.title}: {n.text}
                    </p>
                  ))}
                </article>
              ))}
            </div>
          </Section>

          <Section title={t('relMind')}>
            {circuit.relationshipFlags.length === 0 && circuit.mindFears.length === 0 ? (
              <p className={styles.heroSub}>{t('noRelFlags')}</p>
            ) : (
              <div className={styles.insightGrid}>
                {circuit.relationshipFlags.map((n) => (
                  <article key={n.id} className={cn(styles.insightCard, n.tone === 'challenging' ? styles.insightCaution : styles.insightInfo)}>
                    <h4 className={styles.insightTitle}>{n.title}</h4>
                    <p className={styles.insightText}>{n.text}</p>
                  </article>
                ))}
                {circuit.mindFears.map((n) => (
                  <article key={n.id} className={cn(styles.insightCard, styles.insightCaution)}>
                    <h4 className={styles.insightTitle}>{n.title}</h4>
                    <p className={styles.insightText}>{n.text}</p>
                  </article>
                ))}
              </div>
            )}
          </Section>

          <Section title={t('jobDisruption')}>
            <article className={cn(styles.insightCard, circuit.jobDisruption.active ? styles.insightCaution : styles.insightInfo)} style={{ marginBottom: '0.75rem' }}>
              <h4 className={styles.insightTitle}>{circuit.jobDisruption.headline}</h4>
              <p className={styles.insightText}>{circuit.jobDisruption.caveat}</p>
            </article>
            <div className={styles.insightGrid}>
              {circuit.jobDisruption.flavors.map((f) => (
                <article key={f.id} className={cn(styles.insightCard, f.active ? styles.insightHighlight : styles.insightInfo)}>
                  <h4 className={styles.insightTitle}>
                    {f.name}
                    {f.active
                      ? <span className={cn(styles.pill, styles.pillVg)} style={{ marginLeft: 8 }}>{t('active')}</span>
                      : <span className={styles.pill} style={{ marginLeft: 8 }}>{t('ref')}</span>}
                  </h4>
                  <p className={styles.insightText}>{f.nature}</p>
                </article>
              ))}
            </div>
          </Section>

          <Section title={t('practiceRules')}>
            <ul style={{ margin: 0, paddingLeft: '1.1rem', color: 'var(--text-secondary)', fontSize: 'var(--text-sm)', lineHeight: 1.55 }}>
              {circuit.practiceAdvice.map((a) => (
                <li key={a} style={{ marginBottom: 6 }}>{a}</li>
              ))}
            </ul>
          </Section>
        </>
      )}
    </>
  )
}
