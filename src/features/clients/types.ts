// Client CRM records as the /api/clients routes return them.

export interface ClientNote {
  content:   string
  category:  'general' | 'remedy' | 'prediction' | 'session'
  createdAt: string
}

export type RemedyStatus = 'suggested' | 'started' | 'completed' | 'abandoned'

export interface ClientRemedy {
  _id?:        string
  title:       string
  description: string
  status:      RemedyStatus
  prescribedAt: string
}

export interface Client {
  _id:       string
  name:      string
  email?:    string
  phone?:    string
  birthDate: string
  birthTime: string
  birthPlace:string
  latitude:  number
  longitude: number
  timezone:  string
  tags:      string[]
  notes:     ClientNote[]
  remedies:  ClientRemedy[]
  status:    'active' | 'inactive' | 'prospective'
  lastSessionAt?: string
  nextSessionAt?: string
  totalSessions:  number
  /** Running dasha, added by the list endpoint only. */
  activeDasha?:   string | null
  activeDashaStart?: string
  activeDashaEnd?: string
  dashaAlert?: { type: 'MD_CHANGE' | 'AD_CHANGE'; date: string; lord: string } | null
  followUpAt?: string
  createdAt:  string
}

/** Birth details sent when adding or editing a client. */
export interface ClientBirth {
  name: string
  birthDate: string
  birthTime: string
  birthPlace: string
  latitude: number
  longitude: number
  timezone: string
}
