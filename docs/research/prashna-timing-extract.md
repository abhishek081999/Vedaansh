# Prashna: timing of events (ch. 16, pp. 369–385) — extract

Our own summary of what the engine (`src/lib/engine/prashnaTiming.ts`) implements. Tab: Prashna M1 → Essentials → Timing.

## Methods
1. **Combinations with a time**: enemy arrival or grief; gain of money; danger to a patient (shown as critical periods, with a counsel note); rain and the onset of the rains; recovery of lost property; return of a person (planet in or near the 4th, strongest planet's house × navamsha mobility in months, first occupied sign, 7th lord retrograde, Jupiter/Venus placements); peace treaty.
2. **Signifying planet**: the period a planet stands for (Su 6 mo, Mo 48 min, Ma 1 day, Me 2 mo, Ju 1 mo, Ve 15 d, Sa 1 yr, Ra 8 mo, Ke 3 mo) × its navamsha count in its sign, for the karyesh and the Lagna-navamsha lord; prefer the stronger.
3. **Reduced Vimshottari**: 120 years → 360 days (years × 3 days), sub-periods in proportion; balance from the Moon's star; the elapsed part closes the year.
4. **Trisphuta dasha**: the same, from Lagna + Moon + Mandi.
5. **Transits**: Moon to the Lagna / Lagna lord / karya bhava / karyesh / 4th / 4th lord; the Moon's last crossing of the 6th lord as illness onset; Lagna lord and karyesh reaching their houses; planets fresh in a sign; Saturn's house.
6. **Tajik**: closest aspecting contact (friendly 3/5/9/11 or hostile 1/4/7/10 signs) of the Lagna lord and the karyesh; ithsala future, ishraf past, exact present. Table I (house type × sign) gives each planet a unit; Table II (two units × Lagna mobility) gives the result; degrees between them = that many units. Nodes use a mean motion between Jupiter and Saturn (as the author does). Orb not required (Ill. 3 is just outside).

7. **Grave indicators** (patient queries only, shown with a counsel note): the six combinations the chapter draws from its first case.
8. **Tajik extras**: further contacts of the Lagna lord / karyesh within orb, any other pair within 1°, the Table-I-only reading, the open same-unit question, and the ×3 for retrograde planets, all shown as alternatives.
9. **Reference**: the book's full table of sub-periods (days and hours), generated from the periods.

## Checks (tests in `__tests__/engine/prashnaTimingHiLeak.test.ts`)
- Book example: Mars 17° Cp (10th, days) and Saturn 20° Sc (8th, months), movable Lagna → weeks, ~3 weeks.
- Ill. 1: Jupiter and Mercury both 16°41′ → now.
- Ill. 2: Jupiter 22°43′ separating from the node 22°04′, M + M, dual Lagna → months, ~20 days ago.
- Ill. 3: 8th lord Moon separating from Jupiter by 10°55′, Y + M, dual Lagna → years, ~10 years 11 months ago.
- Reduced dasha table values (Venus 60 days, Venus–Jupiter 8 days, Ketu–Ketu ~1 d 5 h).

## Open points the author flags
Fixed vs dual Lagna order in Table II; whether Table II applies when both planets give the same unit; whether retrogression triples the time; how to choose between the karyesh and Lagna-navamsha lord.
