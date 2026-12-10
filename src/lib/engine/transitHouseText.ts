// ─────────────────────────────────────────────────────────────
//  src/lib/engine/transitHouseText.ts
//  Plain-language transit text: what each graha's transit through a
//  house (counted from Lagna) brings, and the topics of each house.
//  Written for transits, never borrowed from natal placement text.
// ─────────────────────────────────────────────────────────────

import type { EngineLang } from '@/lib/engine/lang'
import { HOUSE_THEMES_EN } from '@/lib/engine/eclipseImpact'
import { ECLIPSE_HOUSE_THEMES_HI } from '@/lib/engine/locale/eclipseImpact.hi'
import { TRANSIT_FAST_TEXT_HI } from '@/lib/engine/locale/transitHouseText.hi'
import { TRANSIT_INTERPRETATIONS_HI } from '@/lib/engine/locale/transits.hi'

/** Fast grahas: transits of days (Moon) to weeks (Sun, Mars, Mercury, Venus). */
export const TRANSIT_FAST_TEXT: Record<'Su' | 'Mo' | 'Ma' | 'Me' | 'Ve', Record<number, string>> = {
  Su: {
    1: 'A month of higher visibility and drive. Take the lead, but watch ego clashes and overheating.',
    2: 'Attention turns to money and family. Speak carefully — words land harder than you mean.',
    3: 'Courage and initiative rise. A good month to push plans, pitch ideas and take short trips.',
    4: 'Focus shifts to home and parents. Some restlessness at home is possible — make time for rest.',
    5: 'Creativity and confidence shine. Good for study and self-expression; avoid risky bets.',
    6: 'Energy to beat competition, clear pending work and fix health routines. Rivals give way.',
    7: 'Partners and clients take centre stage. Respect their view — ego clashes are the main risk.',
    8: 'A lower-energy month. Guard your health, avoid confrontations and keep finances private.',
    9: 'Guidance from elders, teachers or your father. Good for study, travel and long-term planning.',
    10: 'Career gets a push — recognition and dealings with authority go well. Show your work.',
    11: 'Gains and goals come within reach. Good for networking and asking for what you want.',
    12: 'Expenses and fatigue rise. Rest, finish old work and avoid starting big ventures.',
  },
  Mo: {
    1: 'Feelings run strong for a couple of days. Good for self-care and personal plans.',
    2: 'Mood is tied to money and family. A good spell for savings and family talks.',
    3: 'Restless, sociable energy. Good for calls, messages and short errands.',
    4: 'Home and comfort pull you in. A calm spell for family time and rest.',
    5: 'A light, creative mood. Good for hobbies, children and romance.',
    6: 'A practical spell for chores, health routines and clearing small problems.',
    7: 'Focus moves to partners and other people. Good for meetings and shared plans.',
    8: 'An emotionally sensitive couple of days. Go easy; avoid arguments and big decisions.',
    9: 'A hopeful mood. Good for learning, prayer and advice from elders.',
    10: 'Work is on your mind. Good for visible tasks and meeting deadlines.',
    11: 'A good spell for friends, gains and getting replies to requests.',
    12: 'A tired or withdrawn mood. Sleep, reflect and keep spending in check.',
  },
  Ma: {
    1: 'Energy and impatience rise. Channel it into exercise; avoid haste, injuries and quarrels.',
    2: 'Sharp speech and spending urges. Watch family arguments and impulsive purchases.',
    3: 'Courage and drive peak. Excellent for bold moves, sport and tough tasks.',
    4: 'Friction at home or over property is possible. Keep calm and check repairs and vehicles.',
    5: 'A restless mind and heated romance. Avoid speculation; put the energy into study or sport.',
    6: 'A strong period to beat rivals, clear debts and get fit. Competition works in your favour.',
    7: 'Tension with partners is possible. Avoid ultimatums and choose your words carefully.',
    8: 'An accident- and conflict-prone stretch. Drive carefully and avoid risky activities.',
    9: 'A drive to act on your beliefs. Avoid arguments with elders or teachers; travel with care.',
    10: 'Ambition and action at work. Good for hard targets; avoid clashes with bosses.',
    11: 'Gains through effort and initiative. Good for pushing projects and sales.',
    12: 'Hidden drains on energy and money. Rest well and avoid needless expenses or disputes.',
  },
  Me: {
    1: 'Your mind is quick and curious. Good for learning, writing and presenting yourself.',
    2: 'Good for financial planning, negotiations and clear talks with family.',
    3: 'Busy with messages, paperwork and short trips. Good for writing and sales.',
    4: 'Good for home paperwork, property documents and study at home.',
    5: 'Sharp thinking for study, exams and creative ideas. Good for planning.',
    6: 'Good for problem-solving, health routines and settling disputes with facts.',
    7: 'Good for contracts, negotiations and clear talks with partners.',
    8: 'Research and detail work go well. Double-check documents and avoid gossip.',
    9: 'Good for courses, teaching and planning travel. Your ideas broaden.',
    10: 'Good for work communication, presentations and business deals.',
    11: 'Gains through networking, trade and smart ideas. Good for follow-ups.',
    12: 'Focus is scattered. Recheck plans and documents; good for quiet study.',
  },
  Ve: {
    1: 'Charm and comfort increase. Good for appearance, relationships and enjoying life.',
    2: 'Good for income, family gatherings and buying things of lasting value.',
    3: 'Pleasant contacts and creative expression. Good for art, social media and short trips.',
    4: 'Comfort at home rises. Good for decorating, vehicles and family harmony.',
    5: 'Romance, creativity and fun are favoured. Good for dating and hobbies.',
    6: 'Relationships need effort and spending needs control. Go easy on indulgence.',
    7: 'Relationships and partnerships are favoured. Good for dating, marriage talks and deals.',
    8: 'Unexpected gains or support through others. Keep shared finances transparent.',
    9: 'Good for travel, learning and generosity. Luck through elders and mentors.',
    10: 'Diplomacy helps at work. Good for client-facing roles, design and teamwork.',
    11: 'Gains, social life and wishes are favoured. Good for networking and celebrations.',
    12: 'Pleasures and comforts — and spending on them. Good for rest; watch the budget.',
  },
}

/** Transit-specific house themes for the slow grahas (house from Lagna). */
export const TRANSIT_INTERPRETATIONS: Record<string, Record<number, string>> = {
  Ju: {
    1: "A cycle of personal growth and new beginnings. Confidence and vitality increase.",
    2: "Financial growth and expansion of family resources. Values become more philosophical.",
    3: "Enhanced communication, learning new skills, and supportive short journeys.",
    4: "Expansion of domestic happiness, property gains, and deepened inner peace.",
    5: "Peak creativity, joy through children, and success in education or romance.",
    6: "Success over obstacles, improved health routines, and meaningful service.",
    7: "Expansion in partnerships and public relations. Growth through collaboration.",
    8: "Psychological transformation and gains through legacy or shared resources.",
    9: "Broadening horizons through travel, wisdom, and higher philosophical study.",
    10: "Significant career advancement, social recognition, and professional peak.",
    11: "Fulfillment of long-held desires and great social networking success.",
    12: "Introspective healing, spiritual expansion, and growth in solitude."
  },
  Sa: {
    1: "Discipline of self-identity. A time for building a serious foundation for the future.",
    2: "Focus on financial discipline and long-term security. Restructuring family duties.",
    3: "Mental discipline and hard work in acquiring precise skills or communication.",
    4: "Taking responsibility for domestic life and home-related foundations.",
    5: "Structure in creative pursuits and a serious approach to children's education.",
    6: "Hard work in health management and daily service. Clearing debts/obstacles.",
    7: "Testing and strengthening of commitments. Realism in partnerships.",
    8: "Facing transformations with endurance. Prudence in shared financial matters.",
    9: "Structured approach to higher ethics and long-term vision. Testing beliefs.",
    10: "Heavy professional duties. Integrity leads to solid corporate or social status.",
    11: "Refining social circles. Connecting with serious, goal-oriented groups.",
    12: "Closure of old cycles. Introspection and clearing of subconscious burdens."
  },
  Ra: {
    1: "Ambition for self-projection. A drive to innovate one's public identity.",
    2: "Focus on unconventional wealth creation or change in family values.",
    3: "Courageous communication and curiosity for cutting-edge technology/travel.",
    4: "Restlessness in the domestic sphere. Seeking unconventional roots.",
    5: "Intense focus on creative speculation or unique educational paths.",
    6: "Innovative approaches to health and routine. Winning over subtle enemies.",
    7: "Unconventional attractions in partnerships. Intense focus on the 'Other'.",
    8: "Fascination with hidden secrets or rapid transformational shifts.",
    9: "Quest for foreign wisdom or unconventional spiritual paths.",
    10: "Ambitious drive for fame and status. Unusual paths to career success.",
    11: "Engagement with diverse social networks. Sudden gains through technology.",
    12: "Intense dreams and exploration of foreign lands or subconscious depth."
  },
  Ke: {
    1: "Detachment from self-ego. A cycle of internal focus and spiritual identity.",
    2: "Detachment from material possessions. Focus on inner values and spiritual family.",
    3: "Introspection in communication. Letting go of superficial interests.",
    4: "Letting go of domestic attachments. Focus on inner emotional security.",
    5: "Spiritual approach to creativity and education. Detachment in romance.",
    6: "Transcending daily conflicts. Service without attachment to results.",
    7: "Detachment from public projection. Focus on spiritual/karmic relations.",
    8: "Deep spiritual transformation and letting go of shared attachments.",
    9: "Transcending formal religion. Seeking the essence of wisdom.",
    10: "Detachment from fame and status. Working with a sense of higher purpose.",
    11: "Pruning of social desires. Focus on spiritual communities.",
    12: "Ultimate release and spiritual liberation. High introspective growth."
  }
}

/** One- or two-sentence reading of `planet` transiting `house` (from Lagna). */
export function transitHouseText(planet: string, house: number, lang: EngineLang = 'en'): string | null {
  if (lang === 'hi') {
    return TRANSIT_FAST_TEXT_HI[planet]?.[house] ?? TRANSIT_INTERPRETATIONS_HI[planet]?.[house] ?? null
  }
  return TRANSIT_FAST_TEXT[planet as keyof typeof TRANSIT_FAST_TEXT]?.[house] ?? TRANSIT_INTERPRETATIONS[planet]?.[house] ?? null
}

/** Plain topics of a house, e.g. "home, mother, peace of mind and property". */
export function houseTopics(house: number, lang: EngineLang = 'en'): string {
  return (lang === 'hi' ? ECLIPSE_HOUSE_THEMES_HI[house] : HOUSE_THEMES_EN[house]) ?? ''
}
