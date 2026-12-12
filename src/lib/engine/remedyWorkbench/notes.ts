// ─────────────────────────────────────────────────────────────
//  src/lib/engine/remedyWorkbench/notes.ts
//  Notes: every remedy teaching from the classes, gathered in one
//  place by topic — the same tables the other tabs read from, with
//  nothing chart-specific. Pure. Server only (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import { fill } from '@/lib/engine/lang'
import {
  ADITYAS, ARIES_KB, BEEJ_MEANINGS, BELPATRA_RULES, DIRECTION_KB, ELEMENT_KB, GUNA_REMEDY, PLANET_KB, PRE_REMEDY_QUESTIONS,
  PRINCIPLES, REMEDY_GRAHAS, REMEDY_LEVELS, REMEDY_OBJECTIVES, SANKAT_FORMS, SOURCES, VARGA_LAYERS, VERIFY_METHOD, YUGA_TIMING,
  bi, type Bi, type DirectionId, type Element, type Guna, type RemedyGraha,
} from '@/lib/engine/remedyWorkbench/knowledge'
import {
  DEITY_HIERARCHY, DEITY_LEVEL_KB, DEITY_PRINCIPLES, EMPTY_SIGN_NOTE, GURU_CHANNELS, GURU_TEACHINGS, KULA_RULES, LEVEL_ORDER,
  MAHAVIDYA_NOTE, MULTI_PLANET_NOTE, PANCHAYATAN, PLANET_FORM_QUALITY, REMEDY_PURPOSES, REMEDY_STEPS, SIGN_DOMAINS, SIGN_PLANET_FORMS,
  SITUATIONAL_REMEDIES, SWARUPAS, VENUS_KETU_SCORPIO, WORSHIP_GUNAS, type DeityLevelId,
} from '@/lib/engine/remedyWorkbench/deities'
import {
  BEFORE_JAPA, CASE_REMEDIES, CLASSES, COUNSEL, GIVING, INTERRUPTIONS, KALI_KULA, MANTRA_RULES, MONTHS, MUHURTA_TABLE, PATRA_METHOD,
  QUICK_REMEDIES, SHRI_KULA, SIDDHA_VIDYA, SIDDHIS, SUTAK, TIMING_NOTES, TYPES, UPASANA,
} from '@/lib/engine/remedyWorkbench/mantra'
import { MANTRA_TEXT_GROUPS, PLANET_MANTRAS } from '@/lib/engine/remedyWorkbench/texts'
import { GEM_ENEMIES, GEM_FRIENDS, GEM_KB, GEM_METHOD, GEM_NOTES } from '@/lib/engine/remedyWorkbench/gems'
import {
  BATHS, BODY_MAP, CLIENT_RULES, COMING_TOPICS, DAAN_RULES, FESTIVAL_REMEDIES, GANESHA_FORMS, HEALTH_CASES, HEALTH_READING,
  HEALTH_VARGAS, NADIS, REMEDY_AREAS, REMEDY_LADDER, ROOT_RULES, SANKALPA_RULES, SHRAPS, UPAY_KB,
} from '@/lib/engine/remedyWorkbench/upay'
import {
  ADDICTION, DIRECTION_RULES, DOSHA_KB, DOSHA_NOTES, MATCH_RULES, NOTES_SUMMARY, PRACTICE_NOTES, PROBLEM_AREAS, REMEDY_GIVING, SNAKE_DREAMS,
} from '@/lib/engine/remedyWorkbench/problems'
import { CHART_RULE_GROUPS } from '@/lib/engine/remedyWorkbench/chartRules'
import type { ChartCtx } from '@/lib/engine/remedyWorkbench/util'

export interface WorkbenchNoteGroup { title: string; items: string[] }
export interface WorkbenchNoteSection { id: string; title: string; groups: WorkbenchNoteGroup[] }
export interface WorkbenchNotes { sections: WorkbenchNoteSection[]; count: number }

const SEP = ' — '

export function buildNotes(ctx: ChartCtx): WorkbenchNotes {
  const { t, gName, signName } = ctx
  const L = (xs: Bi[]) => xs.map(t)
  const g = (title: Bi, items: string[]): WorkbenchNoteGroup => ({ title: t(title), items })
  const sec = (id: string, title: Bi, groups: WorkbenchNoteGroup[]): WorkbenchNoteSection => ({ id, title: t(title), groups: groups.filter(x => x.items.length) })
  const lbl = (label: Bi, v: string) => `${t(label)}: ${v}`

  const planetLines = REMEDY_GRAHAS.map(id => {
    const k = PLANET_KB[id]
    return [
      `${gName(id)}${SEP}${t(k.devata)}`,
      lbl(bi('Avatar', 'अवतार'), `${t(k.avatar)} (${t(k.avatarWhy)})`),
      lbl(bi('Jaimini / Parashara deity', 'जैमिनी / पाराशर देवता'), `${t(k.jaimini)} / ${t(k.parashara)}`),
      lbl(bi('Adhi / pratyadhi devata', 'अधि / प्रत्यधि देवता'), `${t(k.adhi)} / ${t(k.pratyadhi)}`),
      lbl(bi('Direction, time, japa, samidha', 'दिशा, समय, जप, समिधा'), `${t(DIRECTION_KB[k.direction].label)}, ${t(k.timeOfDay)}, ${k.japa.toLocaleString('en-IN')}, ${t(k.samidha)}`),
      lbl(bi('Weak signs', 'कमजोरी के लक्षण'), t(k.weakSigns)),
      lbl(bi('Behaviour', 'व्यवहार'), t(k.behaviour)),
      lbl(bi('Remedies', 'उपाय'), k.remedies.map(r => (r.when ? `${t(r.text)} (${t(r.when)})` : t(r.text))).join('; ')),
      ...(k.avoid.length ? [lbl(bi('Avoid', 'न करें'), k.avoid.map(t).join('; '))] : []),
      ...(UPASANA[id] ? [lbl(bi('Upasana', 'उपासना'), t(UPASANA[id]!))] : []),
      lbl(bi('Sankat form', 'संकट रूप'), t(SANKAT_FORMS[id])),
    ].join('\n')
  })

  const sections: WorkbenchNoteSection[] = [
    sec('basics', bi('Before giving a remedy', 'उपाय देने से पहले'), [
      g(bi('Questions to ask first', 'पहले पूछने के प्रश्न'), L(PRE_REMEDY_QUESTIONS)),
      g(bi('Why remedies are given', 'उपाय क्यों दिए जाते हैं'), [...L(REMEDY_OBJECTIVES), ...L(REMEDY_PURPOSES)]),
      g(bi('Steps', 'चरण'), L(REMEDY_STEPS)),
      g(bi('Levels: graha, devata, avatar', 'स्तर: ग्रह, देवता, अवतार'), REMEDY_LEVELS.map(l => `${t(l.label)}${SEP}${t(l.works)}`)),
      g(bi('Principles', 'सिद्धांत'), [...L(PRINCIPLES), t(VERIFY_METHOD)]),
      g(bi('The remedy ladder and areas', 'उपाय की सीढ़ी और क्षेत्र'), [...L(REMEDY_LADDER), ...L(REMEDY_AREAS)]),
    ]),
    sec('giving', bi('Giving a remedy and the client', 'उपाय देना और व्यक्ति'), [
      g(bi('How to hand a remedy over', 'उपाय कैसे सौंपें'), L(REMEDY_GIVING)),
      g(bi('Giving a mantra', 'मंत्र देना'), L(GIVING)),
      g(bi('Client rules', 'व्यक्ति के नियम'), L(CLIENT_RULES)),
      g(bi('Counselling', 'परामर्श'), L(COUNSEL)),
      g(bi('Temple direction', 'मंदिर की दिशा'), L(DIRECTION_RULES)),
    ]),
    sec('deities', bi('Deities', 'देवता'), [
      g(bi('Hierarchy and order of levels', 'पदानुक्रम और स्तरों का क्रम'), [...L(DEITY_HIERARCHY), t(LEVEL_ORDER)]),
      g(bi('Deity levels', 'देवता स्तर'), (Object.keys(DEITY_LEVEL_KB) as DeityLevelId[]).map(id => `${t(DEITY_LEVEL_KB[id].label)}${SEP}${t(DEITY_LEVEL_KB[id].how)}`)),
      g(bi('Principles', 'सिद्धांत'), [...L(DEITY_PRINCIPLES), t(EMPTY_SIGN_NOTE), t(MULTI_PLANET_NOTE), t(VENUS_KETU_SCORPIO)]),
      g(bi('Panchayatan', 'पंचायतन'), PANCHAYATAN.map(x => `${t(x.deity)}${SEP}${t(x.element)}${SEP}${t(x.form)}`)),
      g(bi('Kula devata', 'कुल देवता'), L(KULA_RULES)),
      g(bi('Swarupas', 'स्वरूप'), SWARUPAS.map(x => `${t(x.deity)}${SEP}${t(x.level)}${SEP}${t(x.form)}`)),
      g(bi('Worship by guna', 'गुण अनुसार उपासना'), WORSHIP_GUNAS.map(x => `${t(x.guna)}${SEP}${t(x.worship)}${SEP}${t(x.use)}`)),
      g(bi('Situational remedies', 'स्थिति अनुसार उपाय'), [...L(SITUATIONAL_REMEDIES), t(MAHAVIDYA_NOTE)]),
      g(bi('Ganesha forms', 'गणेश के रूप'), L(GANESHA_FORMS)),
    ]),
    sec('signs', bi('Signs and planet forms', 'राशियां और ग्रह रूप'), [
      g(bi('Spiritual field of each sign', 'हर राशि का आध्यात्मिक क्षेत्र'), SIGN_DOMAINS.map((d, i) => `${signName(i + 1)}${SEP}${t(d.domain)}${SEP}${t(d.deities)}`)),
      g(bi('Planet forms by sign', 'राशि अनुसार ग्रह रूप'), Object.entries(SIGN_PLANET_FORMS).flatMap(([sg, forms]) =>
        REMEDY_GRAHAS.filter(p => forms?.[p]).map(p => `${signName(Number(sg))}, ${gName(p)}${SEP}${t(forms![p]!)}`))),
      g(bi('What each planet\'s form brings', 'हर ग्रह का रूप क्या लाता है'), REMEDY_GRAHAS.map(p => `${gName(p)}${SEP}${t(PLANET_FORM_QUALITY[p])}`)),
      g(bi('The 12 Adityas', '12 आदित्य'), ADITYAS.map((a, i) => `${signName(i + 1)}${SEP}${t(a.month)}${SEP}${t(a.name)}`)),
      g(bi('Aries lens (Vaishakha)', 'मेष दृष्टि (वैशाख)'), ARIES_KB.map(a => `${t(a.name)} (${t(a.role)})${SEP}${t(a.represents)} ${t(a.disturbed)} ${t(a.remedy)}`)),
    ]),
    sec('planets', bi('The nine planets', 'नौ ग्रह'), [
      g(bi('Planet by planet', 'ग्रह अनुसार'), planetLines),
      g(bi('Planets and the body', 'ग्रह और शरीर'), BODY_MAP.map(b => `${gName(b.id)}${SEP}${t(b.body)}`)),
      g(bi('Belpatra', 'बेलपत्र'), L(BELPATRA_RULES)),
      g(bi('Guru and diksha', 'गुरु और दीक्षा'), [...(Object.keys(GURU_CHANNELS) as RemedyGraha[]).map(p => `${gName(p)}${SEP}${t(GURU_CHANNELS[p]!)}`), ...L(GURU_TEACHINGS)]),
    ]),
    sec('mantra', bi('Mantra and sadhana', 'मंत्र और साधना'), [
      g(bi('Rules', 'नियम'), [...L(MANTRA_RULES), ...L(BEFORE_JAPA)]),
      g(bi('Interruptions and sutak', 'बाधा और सूतक'), [...L(INTERRUPTIONS), ...L(SUTAK)]),
      g(bi('Kinds and classes of mantra', 'मंत्र के प्रकार और वर्ग'), [...L(TYPES), ...L(CLASSES), t(KALI_KULA), t(SHRI_KULA), t(SIDDHA_VIDYA)]),
      g(bi('Is the person fit for a mantra?', 'क्या व्यक्ति मंत्र के योग्य है?'), L(PATRA_METHOD)),
      g(bi('Siddhis', 'सिद्धियां'), L(SIDDHIS)),
      g(bi('Beej, elements, gunas', 'बीज, तत्व, गुण'), [
        ...BEEJ_MEANINGS.map(b => `${t(b.beej)}${SEP}${t(b.meaning)}`),
        ...(Object.keys(ELEMENT_KB) as Element[]).map(e => `${t(ELEMENT_KB[e].label)}${SEP}${t(ELEMENT_KB[e].beej)}${SEP}${t(ELEMENT_KB[e].tools)}`),
        ...(['sattva', 'rajas', 'tamas'] as Guna[]).map(x => `${t(GUNA_REMEDY[x].label)}${SEP}${t(GUNA_REMEDY[x].family)}${SEP}${t(GUNA_REMEDY[x].effect)}`),
      ]),
      g(bi('Directions and dikpalas', 'दिशाएं और दिक्पाल'), (Object.keys(DIRECTION_KB) as DirectionId[]).map(d => `${t(DIRECTION_KB[d].label)}${SEP}${t(DIRECTION_KB[d].dikpala)}${SEP}${t(DIRECTION_KB[d].use)}`)),
      g(bi('Starting a mantra: muhurta and months', 'मंत्र आरंभ: मुहूर्त और मास'), [...MUHURTA_TABLE.map(m => `${t(m.limb)}${SEP}${t(m.good)}`), ...L(MONTHS)]),
      g(bi('When remedies work', 'उपाय कब काम करते हैं'), [...L(TIMING_NOTES), ...YUGA_TIMING.map(y => `${t(y.time)}${SEP}${t(y.yuga)}${SEP}${t(y.sign)}`), ...VARGA_LAYERS.map(v => `${v.range}${SEP}${t(v.label)}`)]),
    ]),
    sec('texts', bi('Mantra and stotra texts', 'मंत्र और स्तोत्र पाठ'), [
      g(bi('Planet mantras', 'ग्रह मंत्र'), REMEDY_GRAHAS.map(p => {
        const m = PLANET_MANTRAS[p]
        return [`${gName(p)}${SEP}${m.beej}`, m.namaskar, m.tantric, m.note ? t(m.note) : null].filter(Boolean).join('\n')
      })),
      ...MANTRA_TEXT_GROUPS.map(gr => g(gr.title, gr.items.map(x => {
        const heard = x.heard ? ` (${t(bi('as heard — confirm', 'जैसा सुना — पुष्टि करें'))})` : ''
        return `${t(x.name)}${SEP}${x.text}${x.note ? `\n${t(x.note)}` : ''}${heard}`
      }))),
    ]),
    sec('gems', bi('Gems, roots, baths and daan', 'रत्न, जड़, स्नान और दान'), [
      g(bi('Gems', 'रत्न'), REMEDY_GRAHAS.map(p => {
        const k = GEM_KB[p]
        return fill(t(bi('{p} — {g}{s}; {f}; {d}, {tm}; japa {j}', '{p} — {g}{s}; {f}; {d}, {tm}; जप {j}')), {
          p: gName(p), g: t(k.gem), s: k.substitute ? ` (${t(k.substitute)})` : '', f: t(k.finger), d: t(k.day), tm: t(k.time), j: k.japa.toLocaleString('en-IN'),
        })
      })),
      g(bi('Gem friends and enemies', 'रत्नों के मित्र और शत्रु'), REMEDY_GRAHAS.map(p => fill(t(bi('{p}: friends {f}; enemies {e}', '{p}: मित्र {f}; शत्रु {e}')), {
        p: gName(p), f: GEM_FRIENDS[p].map(gName).join(', ') || '—', e: GEM_ENEMIES[p].map(gName).join(', ') || '—',
      }))),
      g(bi('Wearing method and notes', 'धारण विधि और नोट्स'), [...L(GEM_METHOD), ...L(GEM_NOTES)]),
      g(bi('Roots and daan', 'जड़ और दान'), [...REMEDY_GRAHAS.map(p => `${gName(p)}${SEP}${t(UPAY_KB[p].root)}${SEP}${t(UPAY_KB[p].daan)} (${t(UPAY_KB[p].when)})`), ...L(ROOT_RULES), ...L(DAAN_RULES)]),
      g(bi('Baths', 'स्नान'), BATHS.map(b => `${gName(b.id)}${SEP}${t(b.method)}`)),
      g(bi('Festivals and nadis', 'त्योहार और नाड़ियां'), [...L(FESTIVAL_REMEDIES), ...L(NADIS)]),
    ]),
    sec('problems', bi('Remedies by problem', 'समस्या अनुसार उपाय'), [
      ...PROBLEM_AREAS.map(a => g(a.title, [
        ...L(a.check),
        ...a.rows.map(r => `${t(r.problem)} → ${t(r.deity)}${SEP}${t(r.remedy)}`),
        ...L(a.notes),
      ])),
      g(bi('Summary table (notes)', 'सारांश तालिका (नोट्स)'), NOTES_SUMMARY.map(r => `${t(r.problem)} → ${t(r.deity)}${SEP}${t(r.mantra)}${SEP}${t(r.duration)}`)),
      g(bi('Mangal matching and Venus–Rahu', 'मांगलिक मिलान और शुक्र–राहु'), L(MATCH_RULES)),
    ]),
    sec('cases', bi('Cases and health', 'केस और स्वास्थ्य'), [
      g(bi('Quick remedies', 'त्वरित उपाय'), L(QUICK_REMEDIES)),
      g(bi('Case remedies', 'केस के उपाय'), CASE_REMEDIES.map(c => `${t(c.problem)}${SEP}${t(c.reason)}${SEP}${t(c.remedy)}`)),
      g(bi('Health cases', 'स्वास्थ्य केस'), HEALTH_CASES.map(c => [t(c.who), t(c.problem), t(c.planets), t(c.dasha), t(c.outlook)].join(SEP))),
      g(bi('Reading a health case', 'स्वास्थ्य केस कैसे पढ़ें'), [...L(HEALTH_READING), ...L(HEALTH_VARGAS)]),
      g(bi('The 108-day vow', '108 दिन का संकल्प'), L(SANKALPA_RULES)),
    ]),
    sec('doshas', bi('Shrap, doshas and addiction', 'श्राप, दोष और नशा'), [
      g(bi('Shraps (class)', 'श्राप (कक्षा)'), L(SHRAPS)),
      g(bi('Doshas (notes)', 'दोष (नोट्स)'), [...DOSHA_KB.map(d => [t(d.name), t(d.looks), t(d.effects), t(d.remedies)].join('\n')), ...L(DOSHA_NOTES)]),
      g(bi('Snake dreams (notes)', 'सांप के सपने (नोट्स)'), L(SNAKE_DREAMS)),
      g(bi('Addiction (notes)', 'नशा (नोट्स)'), L(ADDICTION)),
    ]),
    sec('chart', bi('Rules that switch on with the chart', 'कुंडली से सक्रिय होने वाले नियम'), CHART_RULE_GROUPS.map(x => g(x.title, L(x.items)))),
    sec('other', bi('Other notes', 'अन्य नोट्स'), [
      g(bi('From the class answers', 'कक्षा के उत्तरों से'), L(PRACTICE_NOTES)),
      g(bi('Sources', 'स्रोत'), L(SOURCES)),
      g(bi('Topics for later classes', 'आगे की कक्षाओं के विषय'), L(COMING_TOPICS)),
    ]),
  ]
  return { sections, count: sections.reduce((n, s) => n + s.groups.reduce((m, x) => m + x.items.length, 0), 0) }
}
