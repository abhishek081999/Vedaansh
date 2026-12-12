// ─────────────────────────────────────────────────────────────
//  src/lib/engine/rashiYatra/notesLibrary.ts
//  Rashi Yatra notes library: the class teaching in one place — the
//  twelve stages, the seven-year age arc, how planets deliver through
//  a sign's stage, the yoga rules and how to practise. Built from the
//  knowledge tables so notes and analysis never drift apart. Pure.
//  Server only (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import type { NoteBlock } from '@/lib/engine/medicalLab/notesLibrary'
import {
  ARCS, ARC_ORDER, CASE_FATHER_DEBT, CAVEATS, NINE, PHASE_NAME, PLANET_GIVES, PRACTICE, PRINCIPLES, STAGES, WHY_SEVEN,
  YOGA_GENERAL, YOGA_GROUP, YOGA_GROUP_ORDER, bi, type Bi,
} from '@/lib/engine/rashiYatra/knowledge'

export type { NoteBlock }
export interface LibrarySection { id: string; title: string; intro: string; blocks: NoteBlock[] }

/** What the library needs from the lab context. */
export interface LibCtx {
  t: (x: Bi) => string
  gName: (id: string) => string
}

export function buildRashiYatraLibrary(c: LibCtx): LibrarySection[] {
  const t = (x: Bi) => c.t(x)
  const h = (en: string, hi: string) => c.t(bi(en, hi))
  const years = (a: number, b: number) => `${a}–${b}`
  const sections: LibrarySection[] = []
  const add = (id: string, title: Bi, intro: Bi, blocks: NoteBlock[]) => sections.push({ id, title: t(title), intro: t(intro), blocks })

  // 1 ── Foundation
  add('foundation', bi('The journey through the signs', 'राशियों की यात्रा'), bi('Twelve rashis as twelve stages of the mind, laid on the Kalapurusha\'s life — the Archetypes of Life in Western teaching.', 'बारह राशियां मन की बारह अवस्थाओं के रूप में, कालपुरुष के जीवन पर — पाश्चात्य शिक्षा में जीवन के आदिरूप।'), [
    { kind: 'mindmap', title: h('Rashi Yatra', 'राशि यात्रा'), root: h('Kalapurusha, 0–84', 'कालपुरुष, 0–84'), branches: ARC_ORDER.map((id) => ({
      label: `${t(ARCS[id].name)} · ${t(ARCS[id].word)}`,
      items: ARCS[id].signs.map((r) => { const s = STAGES[r - 1]!; return `${t(s.name)} (${years(s.ageFrom, s.ageTo)}): ${t(s.mind)}` }),
    })) },
    { kind: 'list', title: h('Principles', 'सिद्धांत'), items: PRINCIPLES.map(t) },
    { kind: 'callout', tone: 'info', title: h('Archetypes of Life', 'जीवन के आदिरूप'), text: h('The Western parallel: each sign is a recurring human pattern — child, owner, student, home-maker, hero, servant, partner, transformer, seeker, builder, reformer, mystic. Jyotish adds the timing (seven years a sign) and the planets that live in each stage.', 'पाश्चात्य समानांतर: हर राशि एक बार-बार आने वाला मानवीय ढर्रा है — बालक, स्वामी, विद्यार्थी, गृहस्थ, नायक, सेवक, साथी, रूपांतरक, साधक, निर्माता, सुधारक, रहस्यदर्शी। ज्योतिष इसमें समय (हर राशि सात वर्ष) और हर अवस्था में बैठे ग्रह जोड़ता है।') },
  ])

  // 2 ── The twelve stages
  add('stages', bi('The twelve stages', 'बारह अवस्थाएं'), bi('What the mind says and what the soul says in each sign.', 'हर राशि में मन क्या कहता है और आत्मा क्या कहती है।'), [
    { kind: 'table', title: h('Mind and soul', 'मन और आत्मा'), head: [h('Sign', 'राशि'), h('Stage', 'अवस्था'), h('The mind says', 'मन कहता है'), h('The soul says', 'आत्मा कहती है')],
      rows: STAGES.map((s) => [t(s.name), t(s.title), t(s.mind), t(s.soul)]) },
    { kind: 'table', title: h('Themes and tendencies', 'विषय और प्रवृत्तियां'), head: [h('Sign', 'राशि'), h('Theme', 'विषय'), h('Tendencies', 'प्रवृत्तियां')],
      rows: STAGES.map((s) => [t(s.name), t(s.theme), s.tendencies.map(t).join(', ')]) },
  ])

  // 3 ── The age arc
  add('ageArc', bi('The seven-year age arc', 'सात वर्ष का आयु चाप'), bi('Seven years a sign, 84 years in all, in three arcs of four signs.', 'हर राशि सात वर्ष, कुल 84 वर्ष, चार-चार राशियों के तीन चापों में।'), [
    { kind: 'table', title: h('Age bands', 'आयु खंड'), head: [h('Age', 'आयु'), h('Sign', 'राशि'), h('Phase', 'चरण'), h('Arc', 'चाप')],
      rows: STAGES.map((s) => [years(s.ageFrom, s.ageTo), t(s.name), t(PHASE_NAME[s.phase]), t(ARCS[s.arc].word)]) },
    { kind: 'list', title: h('Why seven years', 'सात वर्ष क्यों'), items: WHY_SEVEN.map(t) },
    { kind: 'list', title: h('The three arcs', 'तीन चाप'), items: ARC_ORDER.map((id) => `${t(ARCS[id].name)}: ${t(ARCS[id].text)}`) },
  ])

  // 4 ── Delivery
  add('delivery', bi('How planets deliver', 'ग्रह कैसे फल देते हैं'), bi('A planet gives its own significations, but in the manner of its sign\'s stage.', 'ग्रह अपने कारकत्व देता है, पर अपनी राशि की अवस्था के ढंग से।'), [
    { kind: 'table', title: h('A planet in each sign', 'हर राशि में ग्रह'), head: [h('Sign', 'राशि'), h('How it delivers', 'कैसे फल देता है')],
      rows: STAGES.map((s) => [t(s.name), t(s.delivery)]) },
    { kind: 'table', title: h('What each planet carries', 'हर ग्रह क्या लाता है'), head: [h('Planet', 'ग्रह'), h('Significations', 'कारकत्व')],
      rows: NINE.map((id) => [c.gName(id), t(PLANET_GIVES[id])]) },
    { kind: 'callout', tone: 'info', title: h('Child and sage', 'बालक और ऋषि'), text: h('The same planet in Aries acts like a child — energetic, direct, impatient; in Pisces it acts detached and wise. Read the stage before judging the planet as good or bad.', 'वही ग्रह मेष में बच्चे जैसा — ऊर्जावान, सीधा, अधीर; मीन में विरक्त और ज्ञानी। ग्रह को अच्छा या बुरा कहने से पहले अवस्था पढ़ें।') },
  ])

  // 5 ── Yogas
  add('yogas', bi('Yogas taught in the same class', 'उसी कक्षा में सिखाए गए योग'), bi('Dhan, Raja (with the Rahu–Ketu principles), Neech Bhang, Vipreet and the Moon yogas.', 'धन, राज (राहु–केतु के सिद्धांतों सहित), नीचभंग, विपरीत और चंद्र योग।'), [
    { kind: 'list', title: h('How to read a yoga', 'योग कैसे पढ़ें'), items: YOGA_GENERAL.map(t) },
    ...YOGA_GROUP_ORDER.map((id): NoteBlock => ({ kind: 'list', title: `${t(YOGA_GROUP[id].title)} — ${t(YOGA_GROUP[id].intro)}`, items: YOGA_GROUP[id].rules.map(t) })),
  ])

  // 6 ── Practice
  add('practice', bi('Practice and caveats', 'अभ्यास और सावधानियां'), bi('How to use the lens on a real chart, and what not to claim.', 'असली कुंडली पर इस दृष्टि का उपयोग कैसे करें, और क्या दावा न करें।'), [
    { kind: 'list', title: h('Reading order', 'पढ़ने का क्रम'), items: PRACTICE.map(t) },
    { kind: 'list', title: h('Caveats', 'सावधानियां'), items: CAVEATS.map(t) },
    { kind: 'callout', tone: 'warn', title: t(CASE_FATHER_DEBT.title), text: t(CASE_FATHER_DEBT.text) },
  ])

  return sections
}
