'use client'
// Moon panel values derived after the reading guard.
import { SubTab } from './moonKalasShared'
import type { MoonKalasManasState } from './useMoonKalasManas'

/** Values derived once the Moon reading exists (tab select, paksha colour, possession titles). */
export function makeMoonKalasView(s: MoonKalasManasState, { data }: { data: NonNullable<MoonKalasManasState['data']> }) {
  const { setSub, t, showFull } = s


  const select = (id: SubTab) => {
    if (!showFull && id !== 'overview') return
    setSub(id)
  }

  const baliColor =
    data.pakshaBali.band === 'full' ? 'var(--teal)'
      : data.pakshaBali.band === 'recovering' ? 'var(--text-gold)'
        : data.pakshaBali.band === 'waning' ? 'var(--text-muted)'
          : 'var(--rose)'

  const activeInsights = data.chartInsights.filter(i => i.active)
  const possessionTitle = data.possessedCount >= 16
    ? t('possAll')
    : data.possessionMode === 'accumulated'
      ? t('possAcc', { n: data.possessedCount })
      : t('possNone')
  const pakshaWord = data.paksha === 'shukla' ? t('shukla') : t('krishna')
  const hasKalas = data.possessedCount > 0

  return { select, baliColor, activeInsights, possessionTitle, pakshaWord, hasKalas }
}

export type MoonKalasView = ReturnType<typeof makeMoonKalasView>
