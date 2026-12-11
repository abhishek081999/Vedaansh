# Prashna: traveller or missing person (working summary)

Source: book chapter 8, "Traveller or Missing Person" (pp. 191–210), with Illustrations 1–4.
Code: `src/lib/engine/prashnaTraveller.ts`, tab `PrashnaTravellerEssentials` (Prashna M1 → Essentials → Traveller).
Tests: `__tests__/engine/prashnaTravellerHiLeak.test.ts` (Illustrations 1–4 plus a made-up safe-return chart).

## Houses
Lagna: the traveller. 4th: well-being, home. 7th: the road. 8th: obstacles, death. Houses 5–10 are the outward half, 11–4 the return half. 2, 3, 5 are the ties (spouse, siblings, children) that pull the person home. The karyesh is the lord of the querist's relation house (optional input).

## Rule groups in the engine
- What is asked: Jupiter or Saturn on the Lagna (classically a fixed one) in a silent query.
- General: Lagna mobility (dual by degree), movable navamsha, sandhi, rising type, malefics in 3/6/11 with benefics in kendras or trikonas, benefics in the 7th, malefics in the 1st and 7th, star lords of the Lagna, Moon, Lagna lord and karyesh, their closest Tajika contacts, amavasya.
- No journey or no return: 8 combinations (the author's reading of the benefic in the 4th as a return is followed).
- Safe return: 14 combinations, including the two from Shatpanchasika.
- On the way, well-being, difficulties, illness.
- Own will or captivity, bandhan yoga, the Bandhana saham.
- Conditions on the road: influence on the 7th, the benefic and malefic counts, durudhura and kartari on the 7th, robbed, harsh treatment, moved on.
- Grave combinations: 10, with the Aries/Libra rule for the 6th and 12th lords.
- Timing: 14 methods; the count-based days and months are computed, and so are the transit ones that can be computed from the present speeds.

## Calibration choices
- Malefics: the Sun, Mars, Saturn and the nodes; Mercury joined by a malefic; the Moon within 12° of the Sun.
- Afflicted: debilitated, combust, joined by a malefic, under two or more malefics, hemmed by malefics, within 1° of the nodes' degree, or retrograde beside the 6th or 8th lord. These are the reasons the chapter gives in Illustration 1.
- Return signs count only benefics that are not afflicted. The chapter discounts afflicted benefics (Illustrations 2 and 3).
- Captivity is confirmed only when a malefic falls on the 8th, which the chapter calls a must. Without it, the tab shows it as not confirmed.
- A Lagna at the sandhi (under 1° or over 29°) is also read as prishtodaya (Illustration 2).
- From the illustrations: the Lagna at the same degree as a malefic or the 8th lord (any sign), a weak Lagna lord with no benefic aspect, and the Lagna lord or Moon in the 8th with no benefic help.
- "Demoted" planets: retrograde in the 7th at 28° or more (just slipped back); direct in the 8th under 2° and slower than half its mean speed (just turned back).
- The days count skips the nodes and the planets behind the rising degree.
- Verdict: unlikely if grave ≥ 2 and con > pro; likely if pro ≥ con + 3; unlikely if con ≥ pro + 3; else doubtful.
