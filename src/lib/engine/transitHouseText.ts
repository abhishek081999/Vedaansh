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
    1: 'A year of growth for you personally. Health, confidence and good judgement improve; watch your weight and over-promising.',
    2: 'Money and family grow. Income, savings and family events (a wedding, a birth) are likely; speak and spend wisely.',
    3: 'You learn, write and reach out more. Short trips and siblings help, but avoid scattering your effort.',
    4: 'Home life improves: a move, a property, a vehicle or more peace at home. Time with your mother is rewarding.',
    5: 'Good for children, study, romance and creative work. Sound advice comes easily; avoid speculation on a hunch.',
    6: 'Pressure from work, health or debt. Jupiter helps you handle it, but don\'t take on loans or new commitments lightly.',
    7: 'Partnerships and marriage are favoured. A good time to marry, sign agreements or find the right client or partner.',
    8: 'Jupiter is weak here. Expect delays, health checks or money tied up in others\' hands; keep savings and insurance in order.',
    9: 'Luck, mentors and long journeys open up. Good for higher study, pilgrimage and help from father or a guide.',
    10: 'Career moves forward: promotion, new role or public credit. Take the responsibility that comes with it.',
    11: 'Income and gains rise and wishes are fulfilled. Friends and networks bring real opportunities.',
    12: 'Spending rises, often on good causes, travel or rest. Plan the budget; good for spiritual practice and time abroad.',
  },
  Sa: {
    1: 'A heavy, serious period for you personally. Fatigue and extra duties are likely; steady routines and rest keep you strong.',
    2: 'Money and family need careful handling. Cut waste, speak gently and save; income grows slowly, not quickly.',
    3: 'Hard work pays off here. Courage and persistence bring results in skills, writing, sales and dealing with rivals.',
    4: 'Home and peace of mind feel strained. Property, vehicle or parents may need attention; don\'t force a move.',
    5: 'Studies, children and romance need patience. Avoid speculation; serious, long-term creative work does well.',
    6: 'One of Saturn\'s best places. You beat competition, clear debts and improve health through discipline.',
    7: 'Relationships and partnerships are tested. Commitments that are real get stronger; be patient with your spouse or partner.',
    8: 'A demanding stretch (Ashtama Shani). Guard health, avoid risky deals and keep a low profile; problems pass with patience.',
    9: 'Luck feels slow and beliefs are tested. Father or teachers may need support; avoid shortcuts in law and ethics.',
    10: 'Heavy workload and accountability at work. Honest effort builds a lasting position; avoid conflicts with superiors.',
    11: 'Steady gains from long effort. Income improves and older, serious contacts prove useful.',
    12: 'Expenses, sleep and loose ends need attention. Close old matters, rest well and keep spending in check.',
  },
  Ra: {
    1: 'Restless ambition and a wish to reinvent yourself. Exciting, but confusing; check health and don\'t rush big changes.',
    2: 'Money comes and goes in unusual ways. Watch speech and family friction; avoid get-rich-quick offers.',
    3: 'Bold moves pay off. Good for media, technology, travel and taking initiative; one of Rahu\'s best places.',
    4: 'Unsettled at home. Possible moves, renovation or worry about mother; keep property papers clear.',
    5: 'Unusual ideas and attractions. Good for research; avoid gambling, risky investments and secret romances.',
    6: 'You overcome rivals, illness and debt. Good for competitive exams, litigation and service; another strong place for Rahu.',
    7: 'Unusual people come into partnerships or marriage. Check agreements and motives carefully before committing.',
    8: 'Sudden changes and hidden matters surface. Look after health, avoid risky deals and secrets that could backfire.',
    9: 'Doubts about beliefs, teachers or father. Good for foreign links and study; avoid taking shortcuts with ethics.',
    10: 'Strong ambition at work. Fast rise or sudden change in career is possible; stay ethical and avoid office politics.',
    11: 'Gains through networks, technology and foreign links. Wishes are fulfilled, sometimes suddenly; Rahu\'s best place.',
    12: 'Spending, travel abroad and disturbed sleep. Good for foreign work and retreat; avoid hidden losses and overspending.',
  },
  Ke: {
    1: 'You feel detached or unsure of yourself. Look after health and avoid hasty decisions; good for inner work.',
    2: 'Less interest in money and family matters. Watch speech, diet and teeth; keep finances simple.',
    3: 'You let go of old interests and push through with quiet courage. Good for research and specialised skills.',
    4: 'Home life feels empty or unsettled. Care for mother and peace of mind; avoid property disputes.',
    5: 'Detachment from romance or studies. Good for spiritual study and research; be patient with children.',
    6: 'You overcome rivals and illness quietly. Good for healing, service and clearing pending work.',
    7: 'Distance or misunderstanding with spouse or partners. Talk openly and don\'t take each other for granted.',
    8: 'Sudden events and spiritual insight. Look after health, especially minor injuries and infections.',
    9: 'You question beliefs and look for your own path. Good for pilgrimage; father or teachers may feel distant.',
    10: 'Less interest in status or a change of direction at work. Do your duty without chasing credit.',
    11: 'Some gains feel less satisfying. Old friendships may fade; focus on goals that truly matter.',
    12: 'A good time to let go, rest and turn inward. Spiritual practice, retreat and ending old patterns are favoured.',
  },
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
