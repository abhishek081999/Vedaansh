// Saved charts as /api/chart/list and /api/chart/search return them.

export interface SavedChart {
  _id:        string
  name:       string
  birthDate:  string
  birthTime:  string
  birthPlace: string
  latitude:   number
  longitude:  number
  timezone:   string
  gender?:    'male' | 'female' | 'other'
  settings:   Record<string, unknown>
  isPublic:   boolean
  isPersonal: boolean
  slug:       string | null
  views:      number
  lastViewedAt: string | null
  tags?:      string[]
  createdAt:  string
}

export type ChartUpdate = Partial<Pick<SavedChart, 'isPublic' | 'slug' | 'tags'>>

export interface Pagination {
  page: number; limit: number; total: number; pages: number
}

/** Library filters. Any of them active (q from 2 characters) switches to /api/chart/search. */
export interface ChartListFilters {
  page: number
  q: string
  gender: string
  startDate: string
  endDate: string
  tag: string
}

export interface ChartListPage {
  charts: SavedChart[]
  pagination: Pagination | null
}
