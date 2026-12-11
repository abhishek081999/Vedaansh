# Prashna: dreshkana swarupa (ch. 18, pp. 429–442) — extract

Our own summary of what `src/lib/engine/prashnaDreshkana.ts` (+ `prashnaDreshkanaTable.ts`) implements. Tab: Prashna M1 → Essentials → Dreshkana.

## The chapter
- The rising dreshkana pictures the person, article or being to be identified: a thief, but also any other person or thing asked about.
- The 36 images (Brihat Jataka, with Saravali additions) are grouped under eight headings: sex; clothes and ornaments; skill and trade; type (ayudha, krura, soumya, mishra, mriga, agni, pakshi, chatushpad, jalchara, sarpa, nigala, sthira); doing or about to do; looks; other; present-day reading.
- Read them liberally: a bow and arrow becomes any small weapon.
- The picture varies with the dreshkana lord's position, aspects and conjunctions.

## Engine
- Rising dreshkana from the ascendant degree (10° parts). Lord by Parashara: the sign, its 5th, its 9th.
- How the picture bends:
  - the lord's house (kendra/trikona clear, 6/8/12 blurred), dignity, retrogression, combustion;
  - benefics or malefics joining or aspecting the lord;
  - planets inside the rising dreshkana.
  - These give an overall clarity: clear, partly or blurred.
- Type tags are read for today in our own words.
- Theft cross-check (via `readTheft`):
  - the sex tally against the dreshkana's sex;
  - the relation shown by the houses the chorgraha rules and occupies. The 9th is the 3rd from the 7th, the spouse's sibling, as in the chapter's case.
- All 36 can be browsed in the tab.

## Illustration check (`__tests__/engine/prashnaDreshkanaHiLeak.test.ts`)
- Feb 28 1996, Virgo 20°22′ → Virgo III: a woman, fine shawl, golden skin, going to a place of worship.
- Lord Venus is exalted. The chorgraha is Venus, the 9th lord: the husband's sister.
- The book counts Saturn as female in the sex tally (5 female to 3 male). `prashnaTheft` counts Saturn as neutral (classical), so its tally ties at 3–3, and the dreshkana then settles it as female.
