// ─────────────────────────────────────────────────────────────
//  src/lib/engine/nakshatraProfessionProfiles.ts
//  English career profile of each of the 27 nakshatras: reference
//  text (Social Studio posts use it). The chart-specific career
//  reading built from it is nakshatraProfession.ts (server only).
// ─────────────────────────────────────────────────────────────

import type { GrahaId } from '@/types/astrology'

export type CareerGana = 'Deva' | 'Manushya' | 'Rakshasa'
export interface NakshatraProfessionProfile {
  index: number
  name: string
  lord: GrahaId
  signs: string
  gana: CareerGana
  coreMeaning: string
  workingStyle: string
  hiddenPower: string
  careerFields: string[]
  bottomLine: string
  pitfall: string
}

// ── 27 Profession profiles ────────────────────────────────────

export const NAKSHATRA_PROFESSIONS: NakshatraProfessionProfile[] = [
  {
    index: 0, name: 'Ashwini', lord: 'Ke', signs: 'Aries', gana: 'Deva',
    coreMeaning: 'Initiation, Beginning',
    workingStyle: 'Fast, Instant Action',
    hiddenPower: 'Speed is Success',
    careerFields: ['Doctor', 'Emergency Medicine', 'Healer', 'Startup Founder', 'Disaster Management'],
    bottomLine: 'The first mover wins; whoever acts fastest succeeds',
    pitfall: 'Over-idealism (Deva)',
  },
  {
    index: 1, name: 'Bharani', lord: 'Ve', signs: 'Aries', gana: 'Manushya',
    coreMeaning: 'Transformation, Control, Endurance',
    workingStyle: 'Works under extreme pressure and can bear pain',
    hiddenPower: 'Endurance = Career Strength',
    careerFields: ['Administration', 'Authority roles', 'Corporate', 'Government', 'High-volume Retail', 'Military'],
    bottomLine: 'High-pressure environments are their domain',
    pitfall: 'Greed (Manushya)',
  },
  {
    index: 2, name: 'Krittika', lord: 'Su', signs: 'Aries/Taurus', gana: 'Rakshasa',
    coreMeaning: 'Cutting, Purification, Sharp decisions',
    workingStyle: 'Binary — all or nothing (Aar ya Paar)',
    hiddenPower: 'Separation Creates Clarity',
    careerFields: ['Surgeon', 'Military', 'Analyst', 'Judge'],
    bottomLine: 'Sharp cuts bring clarity; separation is the tool',
    pitfall: 'Control obsession (Rakshasa)',
  },
  {
    index: 3, name: 'Rohini', lord: 'Mo', signs: 'Taurus', gana: 'Manushya',
    coreMeaning: 'Growth, Attraction, Beautification',
    workingStyle: 'Beautifies and builds everything',
    hiddenPower: 'Wealth through Multiplication',
    careerFields: ['Design', 'Luxury goods', 'Finance', 'Hospitality', 'Real estate'],
    bottomLine: 'Creates and multiplies value — the Wealth Nakshatra',
    pitfall: 'Greed (Manushya)',
  },
  {
    index: 4, name: 'Mrigashira', lord: 'Ma', signs: 'Taurus/Gemini', gana: 'Deva',
    coreMeaning: 'Searching, Exploring, Curiosity',
    workingStyle: 'Endless exploration; the search never stops',
    hiddenPower: 'The Endless Hunt',
    careerFields: ['Research', 'Marketing', 'Sales', 'Product development'],
    bottomLine: 'Exploration that never ends; always aiming higher',
    pitfall: 'Over-idealism (Deva)',
  },
  {
    index: 5, name: 'Ardra', lord: 'Ra', signs: 'Gemini', gana: 'Manushya',
    coreMeaning: 'Destruction for Rebuilding, Innovation',
    workingStyle: 'Breaks systems then innovates',
    hiddenPower: 'Destruction → Innovation',
    careerFields: ['IT', 'Technology', 'System disruption', 'Coding', 'Ethical Hacking'],
    bottomLine: 'Creates chaos first, then builds something entirely new',
    pitfall: 'Greed (Manushya)',
  },
  {
    index: 6, name: 'Punarvasu', lord: 'Ju', signs: 'Gemini/Cancer', gana: 'Deva',
    coreMeaning: 'Restoration, Return to Basics',
    workingStyle: 'A cycle of repeat → improve → repeat',
    hiddenPower: 'Improvisation through Repetition',
    careerFields: ['Teacher', 'Advisor', 'Policy Maker', 'Strategist', 'Consultant'],
    bottomLine: 'Takes years to perfect — but eventually produces a masterpiece',
    pitfall: 'Over-idealism (Deva)',
  },
  {
    index: 7, name: 'Pushya', lord: 'Sa', signs: 'Cancer', gana: 'Deva',
    coreMeaning: 'Nourishment, Silent Support',
    workingStyle: 'Creates support systems quietly',
    hiddenPower: 'Support IS the Power',
    careerFields: ['Support roles', 'Nurturing professions', 'Healthcare infrastructure', 'NGO'],
    bottomLine: 'The invisible backbone that holds everything together',
    pitfall: 'Over-idealism (Deva)',
  },
  {
    index: 8, name: 'Ashlesha', lord: 'Me', signs: 'Cancer', gana: 'Rakshasa',
    coreMeaning: 'Binding, Invisible Control',
    workingStyle: 'Manipulates; binds things invisibly',
    hiddenPower: 'Invisible Control Mechanisms',
    careerFields: ['Politics', 'Psychology', 'Intelligence', 'Covert operations'],
    bottomLine: 'Gets people to act without their realising it',
    pitfall: 'Control obsession (Rakshasa)',
  },
  {
    index: 9, name: 'Magha', lord: 'Ke', signs: 'Leo', gana: 'Rakshasa',
    coreMeaning: 'Legacy, Royal Authority',
    workingStyle: 'Continues and expands inherited power',
    hiddenPower: 'Legacy Power',
    careerFields: ['Bureaucracy', 'Politics', 'Corporate Leadership', 'Business dynasties'],
    bottomLine: 'Carries forward and amplifies the power that came before',
    pitfall: 'Control obsession (Rakshasa)',
  },
  {
    index: 10, name: 'Purva Phalguni', lord: 'Ve', signs: 'Leo', gana: 'Manushya',
    coreMeaning: 'Pleasure, Attraction, Charm',
    workingStyle: 'Attracts through personal charm',
    hiddenPower: 'Charm IS the tool for earning',
    careerFields: ['Media', 'Entertainment', 'Modeling', 'Jewelry', 'Apparel', 'Fashion', 'Management'],
    bottomLine: 'A career built entirely on personal charm and attractiveness',
    pitfall: 'Greed (Manushya)',
  },
  {
    index: 11, name: 'Uttara Phalguni', lord: 'Su', signs: 'Leo/Virgo', gana: 'Manushya',
    coreMeaning: 'Agreement, Structure, Sustainability',
    workingStyle: 'Structured, consistent, disciplined',
    hiddenPower: 'Invisible Discipline',
    careerFields: ['Long-term corporate roles', 'Structured administration', 'Contracts'],
    bottomLine: 'Sustainability over glamour; consistency is the superpower',
    pitfall: 'Greed (Manushya)',
  },
  {
    index: 12, name: 'Hasta', lord: 'Mo', signs: 'Virgo', gana: 'Deva',
    coreMeaning: 'Skill through Hands, Precision',
    workingStyle: 'Hands-on; making livelihood manually',
    hiddenPower: 'Hands = Destiny',
    careerFields: ['Surgery', 'Craft', 'Technology', 'Labor', 'Skilled trades', 'Design'],
    bottomLine: 'Earns through what the hands can do',
    pitfall: 'Over-idealism (Deva)',
  },
  {
    index: 13, name: 'Chitra', lord: 'Ma', signs: 'Virgo/Libra', gana: 'Rakshasa',
    coreMeaning: 'Creating Beautiful Structures',
    workingStyle: 'Combines beauty with precision',
    hiddenPower: 'Beauty WITH Precision',
    careerFields: ['Architecture', 'Interior Design', 'Product Design', 'Art'],
    bottomLine: 'Creates structures that are both functional and beautiful',
    pitfall: 'Control obsession (Rakshasa)',
  },
  {
    index: 14, name: 'Swati', lord: 'Ra', signs: 'Libra', gana: 'Manushya',
    coreMeaning: 'Independence + Flexibility',
    workingStyle: 'Works best with freedom; adapts easily',
    hiddenPower: 'Freedom Breeds Growth',
    careerFields: ['Business', 'Entrepreneurship', 'Independent trade', 'Freelancing'],
    bottomLine: 'Where there is freedom, there is growth',
    pitfall: 'Greed (Manushya)',
  },
  {
    index: 15, name: 'Vishakha', lord: 'Ju', signs: 'Libra/Scorpio', gana: 'Rakshasa',
    coreMeaning: 'Target, Goal, Destination',
    workingStyle: 'Obsessive focus on goals',
    hiddenPower: 'Obsession = Success',
    careerFields: ['Politics', 'Business', 'Passion-driven careers', 'Goal-oriented roles'],
    bottomLine: 'Single-minded, obsessive focus; the goal is everything',
    pitfall: 'Control obsession (Rakshasa)',
  },
  {
    index: 16, name: 'Anuradha', lord: 'Sa', signs: 'Scorpio', gana: 'Deva',
    coreMeaning: 'Friendship, Networking',
    workingStyle: 'Builds entirely through relationships',
    hiddenPower: 'Network = Net Worth',
    careerFields: ['Diplomacy', 'HR', 'Politics', 'Business', 'Corporate management'],
    bottomLine: 'Success comes through who you know; the network is everything',
    pitfall: 'Over-idealism (Deva)',
  },
  {
    index: 17, name: 'Jyeshtha', lord: 'Me', signs: 'Scorpio', gana: 'Rakshasa',
    coreMeaning: 'Superiority, Seniority, Secrecy',
    workingStyle: 'Power through concealment',
    hiddenPower: 'Secrecy IS the Power',
    careerFields: ['Intelligence agencies', 'Senior administration', 'CEO/CXO', 'RAW'],
    bottomLine: 'The more secret the work, the more powerful one becomes',
    pitfall: 'Control obsession (Rakshasa)',
  },
  {
    index: 18, name: 'Mula', lord: 'Ke', signs: 'Sagittarius', gana: 'Rakshasa',
    coreMeaning: 'Root Cause, Foundation, Uprooting',
    workingStyle: 'Breaks things down to the root to understand them',
    hiddenPower: 'Root-level Deconstruction',
    careerFields: ['Research', 'System dismantling', 'Innovation', 'Demolition', 'Policy'],
    bottomLine: 'Must destroy in order to understand, then rebuild from the roots',
    pitfall: 'Control obsession (Rakshasa)',
  },
  {
    index: 19, name: 'Purva Ashadha', lord: 'Ve', signs: 'Sagittarius', gana: 'Manushya',
    coreMeaning: 'Victory through Persuasion',
    workingStyle: 'Keeps persuading; never gives up',
    hiddenPower: 'Convincing Power',
    careerFields: ['Marketing', 'Sales', 'Politics', 'Events', 'Concept Selling'],
    bottomLine: 'Success is the ability to persuade; sells the vision before delivering',
    pitfall: 'Greed (Manushya)',
  },
  {
    index: 20, name: 'Uttara Ashadha', lord: 'Su', signs: 'Sag/Capricorn', gana: 'Manushya',
    coreMeaning: 'Permanent Victory through Discipline',
    workingStyle: 'Consistent, disciplined, long-term commitment',
    hiddenPower: 'Consistency = Victory',
    careerFields: ['Government service', 'Long-term corporate', 'Administrative services'],
    bottomLine: 'NEVER switch jobs — staying IS the strategy; leaving is the biggest mistake',
    pitfall: 'Greed (Manushya)',
  },
  {
    index: 21, name: 'Shravana', lord: 'Mo', signs: 'Capricorn', gana: 'Deva',
    coreMeaning: 'Learning through Listening',
    workingStyle: 'Absorbs knowledge by listening deeply',
    hiddenPower: 'Listening = Knowledge = Power',
    careerFields: ['Communication', 'Media', 'Broadcasting', 'Teaching', 'Counseling'],
    bottomLine: 'Must listen deeply; knowledge and success come through the ears',
    pitfall: 'Over-idealism (Deva)',
  },
  {
    index: 22, name: 'Dhanishtha', lord: 'Ma', signs: 'Cap/Aquarius', gana: 'Manushya',
    coreMeaning: 'Rhythm, Timing, Wealth',
    workingStyle: 'Wealth arrives through perfect timing',
    hiddenPower: 'Timing IS Wealth',
    careerFields: ['Music', 'Operations Management', 'Engineering', 'Production'],
    bottomLine: 'Perfect timing means money; timing is the only variable that matters',
    pitfall: 'Greed (Manushya)',
  },
  {
    index: 23, name: 'Shatabhisha', lord: 'Ra', signs: 'Aquarius', gana: 'Manushya',
    coreMeaning: 'Healing through Isolation',
    workingStyle: 'Works alone; discoveries happen in solitude',
    hiddenPower: 'Isolation = Discovery',
    careerFields: ['Medical Research', 'Psychology', 'Graphic Design', 'AI', 'Space Engineering'],
    bottomLine: 'The more isolated, the more discoveries; solitude is the workplace',
    pitfall: 'Greed (Manushya)',
  },
  {
    index: 24, name: 'Purva Bhadrapada', lord: 'Ju', signs: 'Aquarius/Pisces', gana: 'Manushya',
    coreMeaning: 'Extreme Transformation',
    workingStyle: 'Takes things to the absolute extreme for breakthroughs',
    hiddenPower: 'Extremity Creates Breakthroughs',
    careerFields: ['Philosophy', 'Occult', 'Extreme innovation', 'Radical research'],
    bottomLine: 'True breakthroughs come only by going to extremes',
    pitfall: 'Greed (Manushya)',
  },
  {
    index: 25, name: 'Uttara Bhadrapada', lord: 'Sa', signs: 'Pisces', gana: 'Deva',
    coreMeaning: 'Stability leading to Depth',
    workingStyle: 'Deep mastery through sustained stability',
    hiddenPower: 'Depth = Mastery = Success',
    careerFields: ['Deep consulting', 'Philosophy', 'Mastery-requiring fields'],
    bottomLine: 'Cannot succeed without TRUE depth; mastery is everything',
    pitfall: 'Over-idealism (Deva)',
  },
  {
    index: 26, name: 'Revati', lord: 'Me', signs: 'Pisces', gana: 'Deva',
    coreMeaning: 'Completion, Guidance',
    workingStyle: 'Moves forward by giving and receiving guidance',
    hiddenPower: 'Guidance is the Path',
    careerFields: ['Mentoring', 'Spiritual guidance', 'Completion-oriented roles', 'Counseling'],
    bottomLine: 'Career advances through guidance — both giving it AND seeking it',
    pitfall: 'Over-idealism (Deva)',
  },
]

/** English profile of the nakshatra at this index (0 = Ashwini; wraps). */
export function nakshatraProfessionProfile(index: number): NakshatraProfessionProfile {
  return NAKSHATRA_PROFESSIONS[((index % 27) + 27) % 27]
}
