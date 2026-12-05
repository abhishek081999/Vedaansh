// ─────────────────────────────────────────────────────────────
//  src/lib/engine/finance/sources.ts
//  The texts the finance desk cites. Every factor and yoga names
//  one or more of these, with the chapter or topic.
//
//  Chapters are named by topic, not number: chapter numbers differ
//  between editions (Santhanam, Sharma, Girish Chand).
// ─────────────────────────────────────────────────────────────

/**
 * classical — rule stated in a primary text.
 * modern    — a modern author's rule or compilation of classical rules.
 * vedaansh  — our own weighting, used to turn rules into a band.
 */
export type FinanceEdition = 'classical' | 'modern' | 'vedaansh'

export type FinanceSourceId =
  | 'bphs'
  | 'brihatJataka'
  | 'brihatSamhita'
  | 'tejiMandi'
  | 'phaladeepika'
  | 'saravali'
  | 'jatakaParijata'
  | 'uttaraKalamrita'
  | 'jaiminiSutras'
  | 'raman300'
  | 'pvr'
  | 'kp'
  | 'knRao'
  | 'tajikaNeelakanthi'
  | 'rath'
  | 'vedaansh'

export interface FinanceSource {
  id: FinanceSourceId
  title: string
  author: string
  edition: FinanceEdition
}

export const FINANCE_SOURCES: Record<FinanceSourceId, FinanceSource> = {
  bphs:           { id: 'bphs',           title: 'Brihat Parashara Hora Shastra', author: 'Parashara',            edition: 'classical' },
  brihatJataka:   { id: 'brihatJataka',   title: 'Brihat Jataka',                 author: 'Varahamihira',         edition: 'classical' },
  brihatSamhita:  { id: 'brihatSamhita',  title: 'Brihat Samhita',                author: 'Varahamihira',         edition: 'classical' },
  tejiMandi:      { id: 'tejiMandi',      title: 'Teji-Mandi (Indian trade tradition)', author: 'Traders\' almanacs', edition: 'modern' },
  phaladeepika:   { id: 'phaladeepika',   title: 'Phaladeepika',                  author: 'Mantreswara',          edition: 'classical' },
  saravali:       { id: 'saravali',       title: 'Saravali',                      author: 'Kalyanavarma',         edition: 'classical' },
  jatakaParijata: { id: 'jatakaParijata', title: 'Jataka Parijata',               author: 'Vaidyanatha Dikshita', edition: 'classical' },
  uttaraKalamrita: { id: 'uttaraKalamrita', title: 'Uttara Kalamrita',             author: 'Kalidasa',             edition: 'classical' },
  jaiminiSutras:  { id: 'jaiminiSutras',  title: 'Jaimini Upadesa Sutras',        author: 'Jaimini',              edition: 'classical' },
  pvr:            { id: 'pvr',            title: 'Vedic Astrology: An Integrated Approach', author: 'P. V. R. Narasimha Rao', edition: 'modern' },
  knRao:          { id: 'knRao',          title: 'Double transit of Jupiter and Saturn (teaching)', author: 'K. N. Rao', edition: 'modern' },
  tajikaNeelakanthi: { id: 'tajikaNeelakanthi', title: 'Tajika Neelakanthi',     author: 'Neelakantha',          edition: 'classical' },
  kp:             { id: 'kp',             title: 'KP Readers',                    author: 'K. S. Krishnamurti',   edition: 'modern' },
  raman300:       { id: 'raman300',       title: 'Three Hundred Important Combinations', author: 'B. V. Raman',   edition: 'modern' },
  rath:           { id: 'rath',           title: 'Teachings on Jaimini and the divisional charts', author: 'Sanjay Rath', edition: 'modern' },
  vedaansh:       { id: 'vedaansh',       title: 'Vedaansh weighting',            author: 'Vedaansh',             edition: 'vedaansh' },
}

export interface SourceRef {
  source: FinanceSourceId
  /** Chapter or topic inside the text. */
  where?: string
}

export const src = (source: FinanceSourceId, where?: string): SourceRef => (where ? { source, where } : { source })

/** A rule is classical when any primary text states it, modern when only a modern author does. */
export function editionOf(refs: readonly SourceRef[]): FinanceEdition {
  const eds = refs.map(r => FINANCE_SOURCES[r.source].edition)
  if (eds.includes('classical')) return 'classical'
  if (eds.includes('modern')) return 'modern'
  return 'vedaansh'
}
