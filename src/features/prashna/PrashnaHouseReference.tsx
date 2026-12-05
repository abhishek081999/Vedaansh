'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/prashna/PrashnaHouseReference.tsx
//  What each house covers, praśna uses first. Search answers
//  "which house rules my question?". Reference only.
// ─────────────────────────────────────────────────────────────

import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { ChevronDown, ChevronRight, Home, Search } from 'lucide-react'
import { useLang } from '@/i18n/useLang'
import { termHi } from '@/i18n/jyotish'
import { grahaName } from '@/lib/engine/satpanchasikaFacts'
import {
  getHouseSignifications,
  getPlanetMedical,
  searchHouseSignifications,
  type HouseSignificationGroup,
} from '@/lib/engine/prashnaHouseSignifications'
import { cn } from '@/lib/ui/cn'
import css from './PrashnaHouseReference.module.css'

const HOUSES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]

function PlanetMedicalBlock() {
  const t = useTranslations('prashna.houses')
  const { lang } = useLang()
  const [open, setOpen] = useState(false)
  const Chevron = open ? ChevronDown : ChevronRight
  return (
    <div className={css.planets}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)}
        className={css.planetsToggle}>
        <span className={css.planetsTitle}>{t('planetsTitle')}</span>
        <Chevron size={14} aria-hidden className={css.muted} />
      </button>
      {open && (
        <div className={css.planetsBody}>
          <p className={css.planetsHint}>{t('planetsHint')}</p>
          <dl className={css.planetsList}>
            {getPlanetMedical(lang).map(p => (
              <div key={p.id} className={css.contents}>
                <dt className={css.planetName}>{lang === 'hi' ? termHi(grahaName(p.id)) : grahaName(p.id)}</dt>
                <dd className={css.planetAreas}>{p.areas.join(', ')}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  )
}

/** `muted` dims the title for natal (non-praśna) groups. */
function GroupBlock({ group, muted }: { group: HouseSignificationGroup; muted?: boolean }) {
  return (
    <div className={css.group}>
      <h4 className={cn(css.groupTitle, muted && css.groupTitleMuted)}>{group.title}</h4>
      <ul className={css.groupList}>
        {group.items.map(it => (
          <li key={it.text} className={css.groupItem}>
            {it.text}
            {it.note && <span className={css.itemNote}>{it.note}</span>}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Compact list of what the matter's house covers in praśna, for the Vedic reading. */
export function PrashnaHouseCovers({ house }: { house: number }) {
  const t = useTranslations('prashna.houses')
  const { lang } = useLang()
  const groups = getHouseSignifications(house, lang)?.groups ?? []
  if (!groups.length) return null
  const horary = groups.filter(g => g.prashna)
  const other = groups.filter(g => !g.prashna)
  return (
    <div className={css.stack}>
      <p className={css.note}>{t('coversHint', { n: house })}</p>
      {horary.length > 0 && <div className={cn(css.heading, css.teal)}>{t('inPrashna')}</div>}
      {horary.map(g => <GroupBlock key={g.id} group={g} />)}
      {other.length > 0 && <div className={css.heading}>{t('general')}</div>}
      {other.map(g => <GroupBlock key={g.id} group={g} muted />)}
    </div>
  )
}

export function PrashnaHouseReference({ initialHouse = 1 }: { initialHouse?: number }) {
  const t = useTranslations('prashna.houses')
  const { lang } = useLang()
  const [open, setOpen] = useState(false)
  const [house, setHouse] = useState(initialHouse)
  const [query, setQuery] = useState('')
  // Follow the chosen topic's house when it changes.
  const [seenInitial, setSeenInitial] = useState(initialHouse)
  if (seenInitial !== initialHouse) {
    setSeenInitial(initialHouse)
    setHouse(initialHouse)
  }

  const hits = useMemo(() => searchHouseSignifications(query, lang), [query, lang])
  const byHouse = useMemo(() => {
    const m = new Map<number, typeof hits>()
    for (const h of hits) m.set(h.house, [...(m.get(h.house) ?? []), h])
    return [...m.entries()]
  }, [hits])
  const data = getHouseSignifications(house, lang)
  const prashna = data?.groups.filter(g => g.prashna) ?? []
  const natal = data?.groups.filter(g => !g.prashna) ?? []
  const searching = query.trim().length > 0
  const Chevron = open ? ChevronDown : ChevronRight

  return (
    <section className={cn('card', css.panel)}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
        className={css.panelToggle}
      >
        <Home size={16} aria-hidden className={cn(css.gold, css.iconFixed)} />
        <span className={css.panelTitle}>{t('title')}</span>
        <Chevron size={16} aria-hidden className={cn(css.muted, css.iconFixed)} />
      </button>
      {open && (
        <div className={css.panelBody}>
          <p className={css.intro}>{t('intro')}</p>

          <div className={css.searchWrap}>
            <Search size={14} aria-hidden className={css.searchIcon} />
            <input
              type="search"
              className={cn('input', css.search)}
              aria-label={t('searchAria')}
              placeholder={t('searchPlaceholder')}
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
          </div>

          {searching ? (
            hits.length === 0 ? (
              <p className={css.none}>{t('none')}</p>
            ) : (
              <div className={css.stack}>
                {byHouse.map(([h, list]) => (
                  <div key={h} className={css.hit}>
                    <button type="button" onClick={() => { setHouse(h); setQuery('') }}
                      className={css.hitHouse}>
                      {t('houseN', { n: h })} →
                    </button>
                    <ul className={css.hitList}>
                      {list.map(x => (
                        <li key={`${x.group.id}-${x.item.text}`} className={css.hitItem}>
                          {x.item.text}
                          <span className={cn(css.hitTag, x.group.prashna && css.hitTagPrashna)}> · {x.group.prashna ? t('prashnaTag') : x.group.title}</span>
                          {x.item.note && <span className={css.hitNote}>{x.item.note}</span>}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )
          ) : (
            <>
              <div role="tablist" aria-label={t('houseAria')} className={css.houses}>
                {HOUSES.map(h => {
                  const active = h === house
                  return (
                    <button key={h} type="button" role="tab" aria-selected={active} aria-label={t('houseN', { n: h })} onClick={() => setHouse(h)}
                      className={cn(css.houseBtn, active && css.houseBtnOn)}>
                      {h}
                    </button>
                  )
                })}
              </div>

              <div role="tabpanel" className={css.tabPanel}>
                <h3 className={css.houseTitle}>{t('houseN', { n: house })}</h3>
                {prashna.length > 0 && (
                  <div className={css.prashnaBox}>
                    <div className={cn(css.heading, css.teal)}>{t('inPrashna')}</div>
                    {prashna.map(g => <GroupBlock key={g.id} group={g} />)}
                  </div>
                )}
                {natal.length > 0 && (
                  <div className={css.stack}>
                    <div className={css.heading}>{t('general')}</div>
                    {natal.map(g => <GroupBlock key={g.id} group={g} muted />)}
                  </div>
                )}
                <PlanetMedicalBlock />
              </div>
            </>
          )}
          <p className={css.footnote}>{t('footnote')}</p>
        </div>
      )}
    </section>
  )
}
