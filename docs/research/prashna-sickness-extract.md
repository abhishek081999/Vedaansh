# Prashna — Sickness, Disease and Recovery of Patient (book ch. 7, pp. 149–190)

> Source: `sickness.pdf` (21 pages). Chapter 7, **"Sickness, Disease and Recovery of Patient"**.
> This note lists the rules as the app reads them, grouped as in the engine. It is a working summary, not a transcript.
> In the app: `src/lib/engine/prashnaSickness.ts` (`readSickness`, `sicknessSections`), shown in **Prashna Essentials → Sickness** (Prashna M1, admin and power users). Tests: `__tests__/engine/prashnaSicknessHiLeak.test.ts`, checked against Illustrations 2–6.

## 1. The four kendras
- Lagna the doctor, 4th the treatment, 7th the disease (with the 6th and Virgo), 10th the patient and their will.
- Malefic in the Lagna: wrong diagnosis; at a night query it saves the patient. Benefic in the Lagna, no malefic on it: right diagnosis.
- Benefic in the 4th: right medicine. 4th afflicted: wrong medicine; malefic in the 4th aspected by another: fake medicine. Malefics in 4th and 7th: complications.
- 7th afflicted: complicated disease. 10th afflicted: the patient's conduct worsens it. 10th lord debilitated: weak will to recover.
- Lagna lord–10th lord and 4th lord–7th lord: friendship or ithsala helps, enmity hurts; LL–10L ishraf hurts (marked for testing). 10th lord tied to 7th lord: hard to cure.

## 2. Seat of the disease
- Method 1: houses with malefics on house and lord, the houses of an afflicted Lagna lord, Moon, or 6th lord under malefics. Body parts per house as in the chapter.
- Method 2: rising sign. Lagna and navamsha of the same mobility → movable / fixed / dual = above neck / trunk / below waist. Otherwise the look from the Sun (12th and trines up, 2nd and trines sideways, Sun's sign and trines down; the 3rd, 7th, 11th from the Sun are unclassed). Weak Sun (Libra 0°–3°20′) → shirsho / ubhayo / prishto.
- Method 3: Lagna dreshkana 1/2/3 = above neck / trunk / below waist. Risen degrees = left side, the rest right; reversed in the 7th.
- 36-dreshkana body chart: number the dreshkanas from the rising one (1 head, 2 neck, 3 pelvis; houses 2–6 right, 8–12 mirrored left). Read for planets in or ruling the 6th and 8th. Illustration 1: Ketu in 16 (right jaw), Mars in 34 (left eye).

## 3. Recovery and delay
- Early: benefics in kendras/trikonas (weighted by count, up to 3), aspecting or hemming the Lagna, strong benefic in the Lagna, benefics in 3/6/9/11 or 6/8, Moon in an upachaya under benefics, strong Lagna lord in a kendra, Moon rules (own/exalted with ithsala, own sign in 4/10, shubha kartari), Sun or Moon in 1/4/7 under benefic aspect, Moon in 6/8 protected by paksha and day/night.
- Delay: malefics in kendras, in 8/9/12, on 6/8; 6L tied to 8L or 12L; LL tied to 6L (by PAC or as the LL's closest Tajika contact); LL tied to the 8th; Moon or Venus in the Lagna; LL with Mars; LL in 12; LL in 6/8/12 with 8L in a kendra; weak or afflicted LL or Moon; Rahu in the Lagna; Moon in 4/8 under paap kartari.
- Mixed or neutral: malefics in apoklimas (hereditary), Mars in 1/12 (recovery after suffering), Ketu in 6/8 (hard diagnosis), nodes on LL/Moon/6th (alternative medicine), 6L–8L exchange (disputed).

## 4. Retrograde planets
- In the Lagna: doctor changes. In the 4th: treatment changes, strong relapse. In the 7th: disease other than suspected (sure with a dual Lagna), strong relapse. 4L/7L retrograde: milder relapse. Retrograde benefic in a kendra: relief then relapse. Retrograde in Cancer: relapse from faulty medicine. Moon in ithsala with a retrograde planet outside the kendras: chronic.

## 5. Grave combinations
- Shown with the chapter's caution against pronouncing death hastily. 6L and 8L together in the Lagna, or in kendras under malefics; LL in the 6th (6L in the Lagna) with malefics; LL–8L ithsala (in kendras with malefics is worse); LL or Moon combust in a kendra or 8th with a malefic ithsala; LL 4/6/7 from the 7L; LL weaker than 8L (with Moon in 6/8/12); LL or 8L in a kendra in ithsala with a retrograde or combust planet; Lagna in the Sun's dwadashamsha (read as a Leo D12 sign); Moon in 1 with Sun in 7; Moon 1, Saturn 12, Sun 8, Mars 7 or 12; Moon in 8 in a prishtodaya sign with malefics on kendras; Moon in ithsala with a retrograde planet in a kendra; Moon in 6 with a 7L ithsala; all planets in 1/4/5/8/12; Mars in 8 with LL and 8L.

## 5b. Subtle principles
- The Lagna lord's closest Tajika contact: the 6th lord shows disease or dispute; the 8th lord, life and death. The Moon's nakshatra lord as 6th/8th lord or in the 6th/8th: the same. Mars and Saturn's bhinnashtakavarga: pointer only.

## 6. Timing
- Onset star: count Lagna star → Moon star, then as many again from the Moon star. Cure days by that star (Varaha Mihira table). Mandi ×9, ×12 and Mandi + Moon. Onset by day or night from the stronger of the 6L and planets in the 6th. A planet just entered a sign that is the 6L/8L or afflicts the Lagna or LL: lasts while it stays. Cure by the Moon over the 4L, or the Lagna ×9 / ×12 sphuta signs.

## 7. Nature, specific combinations, trisphuta, sutras
- Planets in or aspecting the 6th (else the 6th lord) give the disease; doshas per planet. Moon's look gives vomiting, urinary or bowel trouble. Mercury vs LL: abhichara or doshas; 6L vs 8L: enmity or doshas. Moon, Mercury, Jupiter afflicted: mind; Jupiter and Venus afflicted: diabetes.
- All 43 specific combinations; No. 28 only when the chart is marked as a wedding chart. Rahu's influence on Saturn (No. 22) is read as conjunction or Rahu's 5/7/9 glance.
- Trisphuta = Lagna + Moon + Mandi: Cancer < Scorpio < Pisces with the nakshatra grades and last-navamsha warnings; destructive signs 9–12 and nakshatras whose number divides by three; fire navamsha for early cure; the nakshatra omen table.
- Five sutras (with the Arudha Lagna) mapped to elements and body parts.
- Cause of danger: the 22nd dreshkana, 64th navamsha and 85th dwadashamsha from the Lagna, with their lords and occupants.

## 8. Birth star (optional input)
- Birth nakshatra and pada; the start of the pada stands for the natal Moon.
- Mandi points that are the vipat, pratyari or vadha tara, or 8th from the natal Moon, mark the onset.
- Varaha grave rule: grave onset star + bad tara + prashna Moon 8th from the birth sign (the onset weekday and tithi are still for the astrologer to check).
- Grave No. 8: a natural malefic 6th lord in the Lagna on the natal Moon.
- Trisphuta on a bad tara, or on the 22nd dreshkana, 64th navamsha or 85th dwadashamsha from the birth pada.
- The nakshatra sutra.

## 9. Other optional inputs
- Onset weekday and tithi: Varaha Mihira's danger rule needs a grave onset star, a Sunday, Tuesday or Saturday, and a rikta (4, 9, 14) or chhidra (6, 8, 12) tithi; when given, the birth-star version also needs them.
- Body part touched while asking: adds that house as a pointer to the seat of the disease.
- Querist's number 1–108: gives the Arudha (a seat pointer) and the navamsha sutra.
- Wedding chart: enables No. 28 (Saturn in the 4th: lack of breast milk).

## Calibration choices
- Moon is a malefic only within 12° of the Sun (the chapter's amavasya query); the theft engine's 72° made most charts read harsh.
- "Afflicted" = debilitated, combust, joined by a malefic, or under two or more malefic influences.
- When the Lagna lord is also the 6th or 8th lord (Aries, Taurus, Libra, Scorpio), that lord's 6th/8th rules are skipped, as the author advises.
- The Sun as 5th or 9th lord (Aries, Sagittarius Lagna) is not counted as a malefic, as in Illustration 6.
- Verdict: likely when for ≥ against + 3, unlikely when against ≥ for + 3 (or 3+ grave combinations with more against), else doubtful. Illustrations 2, 4, 5 read unlikely; 3 and 6 read likely.
