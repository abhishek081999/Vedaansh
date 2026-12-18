'use client'
// Workspace card: your own notes on this chart. Plain notes are free on every
// plan (POST /api/chart/notes); they need a saved chart to attach to.
import dynamic from 'next/dynamic'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { DashCard, DashEmpty } from '@/features/dashboard/DashboardCardShell'
import css from './WorkspaceNotesCard.module.css'

const ChartNotes = dynamic(() => import('@/features/charts/ChartNotes').then((m) => m.ChartNotes), { ssr: false })

export function WorkspaceNotesCard({
  signedIn,
  savedChartId,
  saving,
  onSave,
}: {
  signedIn: boolean
  savedChartId: string | null
  saving: boolean
  onSave: () => void
}) {
  const t = useTranslations('chart.workspaceNotes')
  return (
    <DashCard title={t('title')}>
      {signedIn && savedChartId ? (
        <ChartNotes chartId={savedChartId} hideTitle />
      ) : (
        <div className={css.gate}>
          <DashEmpty>{signedIn ? t('saveFirst') : t('signInFirst')}</DashEmpty>
          {signedIn ? (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onSave} disabled={saving}>
              {saving ? t('saving') : t('save')}
            </button>
          ) : (
            <Link href="/login" className="btn btn-secondary btn-sm">{t('signIn')}</Link>
          )}
        </div>
      )}
    </DashCard>
  )
}
