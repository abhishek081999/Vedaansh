# Prashna: chakras (ch. 15, pp. 355–368)

Source: the user's PDF "chakra in prashna". Implemented in our own words in
`src/lib/engine/prashnaChakra.ts`. The tab is Prashna M1 → Essentials → Chakra
(`src/features/prashna/PrashnaChakraEssentials.tsx`), and the tests are in
`__tests__/engine/prashnaChakraHiLeak.test.ts`.

## What the chapter says

- Chakras support the prashna chart; they do not replace it. Only the
  Sarvatobhadra may be read on its own.
- **Sarvatobhadra.** A 9×9 grid holding:
  - the 28 stars, Abhijit included
  - the 12 signs
  - the five tithi groups and their weekdays: Nanda 1/6/11 Su Ma; Bhadra 2/7/12 Mo Me; Jaya 3/8/13 Ju; Rikta 4/9/14 Ve; Purna 5/10/15 Sa
  - the vowels and consonants

  Vedha is read on the five RANTS points: Rashi (the Moon sign), Akshar
  (the first sound spoken), Nakshatra (the Lagna and Moon stars), Tithi and
  Swara. The nakshatra carries the most weight.
  - Motion sets the direction. Normal motion strikes straight across, and
    only the star there. Fast motion strikes along the forward diagonal.
    Retrograde motion strikes along the backward diagonal. The Sun, Moon,
    Rahu and Ketu strike in all three directions.
  - Benefics: Mo, Me, Ve, Ju. Malefics: Su, Ma, Sa, Ra, Ke.
- **Surya Kalanal.** Count from the Sun's star, 28 stars in all:
  - 28, 1, 2: obstacles, attack, detention
  - 3–9 and 21–27: gains
  - 10 and 20 (the horns): illness, loss, fear
  - 11–19 (the tridents): trouble as bad as death

  Read it for the Lagna star and the name star. It serves illness, disputes
  and travel.
- **Chandra Kalanal.** Count from the Moon's star, which sits on the middle
  spike of the top trident:
  - the tridents (1, 2, 28 / 7–9 / 14–16 / 21–23): extreme hardship, and
    8, 15 and 22 are the worst
  - the eight stars outside the circle: middling
  - inside the circle: 4–5 gains, 11–12 prosperity, 18–19 victory, 25–26 auspicious

  The chapter's example (Moon in Jyeshtha, Lagna in Uttara Ashadha) counts
  4, which gives gains. A test checks this.
- **Sanghat Rashi / Nakshatra.** Used for disputes. The Nakshatra chakra
  uses 27 stars, without Abhijit.
  - Malefics on the Lagna: the querist wants the fight.
  - Malefic vedha: the dispute recurs.
  - Benefic vedha: it settles amicably.
  - Mutual vedha among Mo, Sa, Ma and Ra: the quarrel turns violent.
  - Mo, Me and Ve together or in mutual vedha: rain and lightning.
- **Kot.** Count from the Moon's star (not Krittika), starting in the
  north-east, and place the Lagna star too. Malefics in the middle or on the
  wall moving in, and benefics leaving, mean danger. Use it only when the
  chart already raises a question of life.

- **Rahu Kalanal.** The chapter names it, as a chakra like Surya Kalanal
  used for travel, but does not draw it.
- **Anshswara chakra.** Each star's four padas and their syllables, laid
  over the Sarvatobhadra. The tab shows the table, with Abhijit as
  जु जे जो खा, and highlights the name star.
- **Kot illustration details.** Mercury is the only benefic inside, but it
  rules the 8th, so it does not defend. Retrograde Saturn moves the reverse
  way but is still inside.

## Choices we made (the chapter is silent or only drawn)

- **SBC layout** follows the common drawing: Krittika at the top left, the
  stars running clockwise, and vowels in the corners.
  - Forward means the direction of increasing stars.
  - A planet counts as fast above its mean daily motion and as accelerated
    above 1.25× it. It counts as stationary (kutila, so backward) below 0.1×.
  - A planet sitting on a point counts as vedha on it.
  - The Moon does not strike its own sign or star.
  - Letters missing from the chakra are mapped to their nearest letter
    (ब→व, श→स, ष→ख, aspirate→plain).
  - The verdict is a net score, with the nakshatra points counted double.
- **Rahu Kalanal** uses the Surya Kalanal layout and zones, counted from
  Rahu's star.
- **Surya Kalanal drawing** follows the book: three tridents (11–19), horns
  (10, 20), three cross-lines and two diagonals (3–9, 21–27), and the foot
  of the three verticals (28, 1, 2).
- **Kot drawing** follows the book: each side enters from a corner (the
  first from the top left) and leaves along an axis (the first upward).
- **Kot 8th-lord rule:** a benefic inside that rules the 8th from the
  prashna Lagna is not counted as a defender when the engine judges
  whether the fort is broken.
- **Kalanal zones** were read from the drawings. The Chandra trident spikes
  are taken as 28/1/2, 7/8/9, 14/15/16 and 21/22/23.
- **Sanghat Rashi lines** follow the drawing's four triangles: Ar–Pi–Sc,
  Ta–Aq–Li, Ge–Cp–Vi, Cn–Sg–Le.
- **Sanghat Nakshatra.** The stars sit on a 9-per-side triangle: Ashwini–Ashlesha
  on the right, Magha–Jyeshtha on the base, Mula–Revati on the left. Each
  star is joined to the star at the matching position on the other two
  sides. On points other than the Lagna, occupants count as vedha.
- **Kot** reuses `src/lib/engine/nakshatraKota.ts`. The fort counts as broken
  when at least two malefics are in the middle, they outnumber the benefics
  there, and also either the Lagna is inside, a malefic on the wall is
  moving in, or the benefics are leaving.

## Illustration check (missing girl, 27 Aug 1994, 7:20 PM, New Delhi)

The Moon is in Bharani.
- Inside the fort: Mars (Ardra), Saturn (Shatabhisha), Mercury (P. Phalguni)
  and the Lagna (P. Bhadrapada).
- On the wall, moving in: the Sun (Magha).
- Leaving the fort: Jupiter (Swati) and Venus (Chitra, on the wall).
- The fort is broken, which matches the book.
- **Discrepancy:** the book's drawing puts Ketu in Mrigashira, inside the
  fort. By its own listed longitude (Ar 21°53′), Ketu is in Bharani,
  outside. The engine follows the longitude.
