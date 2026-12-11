# Prashna: miscellaneous / quick techniques (working summary)

Source: chapter "Miscellaneous Techniques in Prashna" (pp. 386–428), Illustrations 1–2.
Code: `src/lib/engine/prashnaQuick.ts` + `prashnaQuickTables.ts` + `prashnaQuickExtra.ts`, UI `PrashnaQuickEssentials` (M1 → Quick Prashna Essentials button).
Tests: `__tests__/engine/prashnaQuickHiLeak.test.ts`.

## Techniques
1. Snapshot — Lagna/Sun/Moon mobility (27 M/F/D rows).
2. Hora — day/night kaal hora lord + thirds + special acts by lord; results by lord.
3. Omens — place/direction/time + anga lakshan / limb-direction tables; auspicious/inauspicious lists; illness / marriage / children topic omens (reference + optional inputs).
4. Nashta jataka — year (Moon D12 → Jupiter), ayana (Lagna hora), season (dreshkona lord + ayana swap; Sun never swaps), month (season solar signs × dreshkona half), date (1° ≈ 3 days in dreshkona), ishtkaal (Sun° × 48 min after sunrise).
5. Inauspicious panchang/muhurta — rikta/ashtami/trayodashi, dagdha tithi (Sun sign), tikshna nakshatras, gandanta, yoga/karana flags; **visha** ghatis (tithi/nak/vaar); **ushna** ghatis; vaar–tithi/nak **dagdha/mrityu**; **Siddhi / Amrita / Sarvartha** favour; **bhadra** (Vishti halves); **sandhi** (tithi/nak/rashi/navamsha); **ekargala** (from 360°−Sun); **sankranti** window (~16 ghatis).
6. Moon techniques — Chandra Kriya (60), Vela (36), Avastha (12) from elapsed nakshatra arc.
7. Rahu–Ketu — affliction of Lagna/LL/Moon, house groups, dual-sign relief, Jupiter aspect (not conjunction).

## Calibration
- Illustrations are fixtures only; no book names in UI.
- Analysis tab tallies chart-based techniques; omen body/direction are optional querist inputs.
- Ghati fracs: tithi/nak from Sun–Moon / Moon lon when not supplied; weekday visha uses sunrise→`at` dayFrac when available.
