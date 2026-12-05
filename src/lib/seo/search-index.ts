/** Public site search corpus — tools, guides, and key pages. */
import type { AppLocale } from '@/i18n/config'
import { listGuides } from '@/lib/seo/guides.hi'
import { TOOL_DOCS_HI } from '@/lib/seo/search-index.hi'

export type SearchDocType = 'tool' | 'guide' | 'page'

export type SearchDoc = {
  title: string
  description: string
  url: string
  type: SearchDocType
  keywords: string[]
}

const TOOL_DOCS: SearchDoc[] = [
  {
    title: 'Free Vedic Birth Chart (Kundali)',
    description: 'Calculate Kundali, Dasha, vargas, and strength tables with Swiss Ephemeris.',
    url: '/',
    type: 'tool',
    keywords: ['kundali', 'birth chart', 'horoscope', 'free chart', 'jyotish'],
  },
  {
    title: 'Daily Panchang',
    description: 'Tithi, Nakshatra, Yoga, Karana, Rahu Kalam, and Hora for your city.',
    url: '/panchang',
    type: 'tool',
    keywords: ['panchang', 'tithi', 'rahu kalam', 'nakshatra today'],
  },
  {
    title: 'Panchang Calendar',
    description: 'Monthly Vedic calendar of Tithi and Nakshatra.',
    url: '/panchang/calendar',
    type: 'tool',
    keywords: ['vedic calendar', 'monthly panchang', 'ekadashi'],
  },
  {
    title: 'Muhurta Finder',
    description: 'Find auspicious time windows for weddings, travel, and events.',
    url: '/muhurta',
    type: 'tool',
    keywords: ['muhurta', 'shubh muhurat', 'auspicious time'],
  },
  {
    title: 'Kundali Matching',
    description: 'Ashtakoot Guna Milan plus married-life matching: Moon emotion, home, and the 7th lord.',
    url: '/compare',
    type: 'tool',
    keywords: ['kundali matching', 'ashtakoot', 'guna milan', 'marriage matching', 'kundali milan', 'married life'],
  },
  {
    title: 'Today\'s Reading',
    description: 'Personal daily reading from your Moon, running dasha, live transits, and panchang.',
    url: '/today',
    type: 'tool',
    keywords: ['today', 'daily horoscope', 'daily prediction', 'gochar', 'personal reading'],
  },
  {
    title: 'Relationship & Marriage',
    description: 'Marriage promise, timing, Mars and Vivah readings, and Navamsha analysis from your chart.',
    url: '/relationship',
    type: 'tool',
    keywords: ['marriage', 'relationship', 'vivah', 'spouse', 'seventh house', 'mangal dosha', 'love'],
  },
  {
    title: 'Career & Profession',
    description: 'Career direction, Dashamsha strength, and professional method readings from your chart.',
    url: '/career',
    type: 'tool',
    keywords: ['career', 'profession', 'job', 'dashamsha', 'd10', 'tenth house'],
  },
  {
    title: 'Finance & Wealth',
    description: 'Money in your chart: wealth yogas, money houses, D2 Hora and D11, Indu and Shree Lagna, Jaimini, Ashtakavarga, KP, a 20-year money timeline and 24 months of money windows.',
    url: '/finance',
    type: 'tool',
    keywords: ['finance', 'wealth', 'money', 'dhana yoga', 'lakshmi yoga', 'income', 'second house', 'eleventh house', 'indu lagna', 'hora', 'd2', 'd11', 'investment'],
  },
  {
    title: 'Dosha & Upay',
    description: 'Pitru, Matru, Sarpa, Guru and related Shrap flags with remedies, children focus, lending risk, and Jupiter timing.',
    url: '/dosha',
    type: 'tool',
    keywords: ['dosha', 'shrap', 'pitru', 'matru', 'sarpa', 'guru dosha', 'remedy', 'upay', 'kanya'],
  },
  {
    title: 'Seven Chakras',
    description: 'All seven chakras scored from your birth chart, transits and dasha, with D9 check, body links, a lifetime dasha map, bija mantras and a practice tracker.',
    url: '/chakras',
    type: 'tool',
    keywords: ['chakra', 'seven chakras', 'energy body', 'kundalini', 'muladhara', 'anahata', 'bija mantra', 'aura'],
  },
  {
    title: 'Nakshatra Analysis',
    description: 'Birth star, Kota Chakra, Navtara, life journey, slow transits, timing, and remedies.',
    url: '/nakshatra',
    type: 'tool',
    keywords: ['nakshatra', 'birth star', 'navtara', 'kota chakra', 'kota pala', 'taramandal', 'latta', 'ghatak'],
  },
  {
    title: 'Jaimini Astrology',
    description: 'Chara Karakas, Chara Dasha, Arudha, and Jaimini tools.',
    url: '/jaimini',
    type: 'tool',
    keywords: ['jaimini', 'chara dasha', 'atmakaraka', 'arudha'],
  },
  {
    title: 'Nadi Astrology',
    description: 'Nadi workspace with the birth chart, planetary positions, and dasha.',
    url: '/nadi',
    type: 'tool',
    keywords: ['nadi', 'bhrigu nandi nadi', 'planetary positions', 'dasha'],
  },
  {
    title: 'Lal Kitab',
    description: 'Lal Kitab Teva, remedies, Varshphal, debts and the 43-day tracker.',
    url: '/lal-kitab',
    type: 'tool',
    keywords: ['lal kitab', 'teva', 'pakka ghar', 'varshphal', 'lal kitab remedies', 'rin'],
  },
  {
    title: 'Prashna (Horary)',
    description: 'Krishneeyam Kerala Prashna for yes/no and timing questions.',
    url: '/prashna',
    type: 'tool',
    keywords: ['prashna', 'horary', 'krishneeyam'],
  },
  {
    title: 'Vedic Numerology',
    description: 'Anka Jyotish predictions, remedies, and name numbers.',
    url: '/numerology',
    type: 'tool',
    keywords: ['numerology', 'moolank', 'bhagyank', 'anka'],
  },
  {
    title: 'Astrocartography',
    description: 'Vedic locality lines and relocation strength.',
    url: '/acg',
    type: 'tool',
    keywords: ['astrocartography', 'acg', 'relocation'],
  },
  {
    title: 'Sarvatobhadra Chakra',
    description: '9×9 transit Vedha grid for timing and muhurta.',
    url: '/sbc',
    type: 'tool',
    keywords: ['sarvatobhadra', 'sbc', 'vedha'],
  },
  {
    title: 'Astro Vastu',
    description: 'Directional strength and Vastu guidance from your Kundali.',
    url: '/vastu',
    type: 'tool',
    keywords: ['vastu', 'dig bala', 'astro vastu'],
  },
  {
    title: 'Transit Hub',
    description: 'Cosmic Roadmap with Vimshottari dasha overlay and live gochar scrubber.',
    url: '/transit/roadmap',
    type: 'tool',
    keywords: ['transit', 'roadmap', 'gochar', 'dasha', 'forecast'],
  },
  {
    title: 'Pricing',
    description: 'Free, Gold, and Platinum plans for Vedaansh.',
    url: '/pricing',
    type: 'page',
    keywords: ['pricing', 'subscription', 'gold', 'platinum'],
  },
  {
    title: 'About Vedaansh',
    description: 'Vision, team, and Guru behind the platform.',
    url: '/about',
    type: 'page',
    keywords: ['about', 'vedaansh', 'team'],
  },
  {
    title: 'Support',
    description: 'Billing, account, and technical help.',
    url: '/support',
    type: 'page',
    keywords: ['support', 'help', 'contact', 'billing'],
  },
  {
    title: 'Jyotish Guides',
    description: 'Educational articles on Kundali, Dasha, Panchang, and matching.',
    url: '/guides',
    type: 'page',
    keywords: ['guides', 'learn', 'blog', 'articles'],
  },
  {
    title: 'App Guide',
    description: 'How to use Vedaansh: charts, dashas, matching, saving, settings and plans.',
    url: '/help',
    type: 'page',
    keywords: ['app guide', 'help', 'how to', 'tutorial', 'faq', 'settings', 'user guide', 'demo'],
  },
]

function guideDocs(locale: AppLocale = 'en'): SearchDoc[] {
  return listGuides(locale).map((g) => ({
    title: g.title,
    description: g.description,
    url: `/guides/${g.slug}`,
    type: 'guide' as const,
    keywords: g.keywords,
  }))
}

/** English tool/page docs, or Hindi title, description, and added Devanagari keywords. */
function toolDocs(locale: AppLocale = 'en'): SearchDoc[] {
  if (locale !== 'hi') return TOOL_DOCS
  return TOOL_DOCS.map((doc) => {
    const hi = TOOL_DOCS_HI[doc.url]
    if (!hi) return doc
    const seen = new Set(doc.keywords.map((k) => k.toLowerCase()))
    const keywords = [...doc.keywords]
    for (const keyword of hi.keywords) {
      const key = keyword.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      keywords.push(keyword)
    }
    return { ...doc, title: hi.title, description: hi.description, keywords }
  })
}

export function getSearchCorpus(locale: AppLocale = 'en'): SearchDoc[] {
  return [...toolDocs(locale), ...guideDocs(locale)]
}

function tokenize(q: string): string[] {
  return q
    .toLowerCase()
    .split(/[^a-z0-9\u0900-\u097f]+/i)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2)
}

/** Ranked search over the static corpus. Empty query → empty results. */
export function searchSite(query: string, limit = 24, locale: AppLocale = 'en'): SearchDoc[] {
  const tokens = tokenize(query)
  if (tokens.length === 0) return []

  const scored = getSearchCorpus(locale).map((doc) => {
    const hay = `${doc.title} ${doc.description} ${doc.keywords.join(' ')}`.toLowerCase()
    let score = 0
    for (const t of tokens) {
      if (doc.title.toLowerCase().includes(t)) score += 8
      if (doc.keywords.some((k) => k.toLowerCase().includes(t))) score += 5
      if (hay.includes(t)) score += 2
    }
    return { doc, score }
  })

  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || a.doc.title.localeCompare(b.doc.title))
    .slice(0, limit)
    .map((s) => s.doc)
}
