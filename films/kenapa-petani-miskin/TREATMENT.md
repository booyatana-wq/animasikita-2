# TREATMENT: "Kenapa Petani Miskin Padahal Panen Melimpah?" (Doodle Cerita, 60 s, vertical 1080×1920, 30 fps)

**Look (from the owner's reference, docs/ref-doodle-cerita.jpg).** Doodle people in a stylised 3D village:

- **People:** a big round white head with dot eyes and line brows and mouth; hair or a peci as a smooth cap; a short tapered shirt (batik or plain); long black stick legs and arms.
- **Sets:** a timber warung with a tin roof and shelves, a rice field, a farmer's house, a village road, and a cooperative barn. Earthy warm palette under a blue sky with clouds, soft midday sun, simple shadows.
- **Subtitles:** karaoke style, white bold words with a dark outline; the word being spoken sits in a yellow box.

**Language:** Bahasa Indonesia. **Voice:** ElevenLabs Genesius, speed 1.1. **Tier:** T1 (narration in every scene, coverage ≥ 85 %, no gap > 1.5 s).

**Characters:**
- **Pak Darto:** the farmer; brown peci, ochre batik shirt.
- **Ujang:** his son; yellow hair, plain teal shirt.
- **Bu Sri:** owns the warung; green headscarf, plain red shirt.
- **The tengkulak:** dark cap, maroon shirt.
- Two neighbours at the cooperative.

## Three candidate structures

1. **One sack's journey (chosen).** We follow one sack of gabah from the field to the market and back to the farmer's hand, with the money counted in his palm. Each cause is a place on that journey: the field at harvest, the road and the trucks, the house where the bills are paid. The fix is a different road for the same sack: into the cooperative's barn and out as packed rice. The sack is the thread through every cut, so the viewer always knows what we are tracking. Every number is an object: a price board, a scale, a stack of notes.
2. **Q&A at the warung.** Ujang asks Bu Sri, and each answer is a cutaway. This is clear, but the warung would hold half the film, and the causes would be told rather than seen.
3. **Countdown "3 sebab".** Three numbered blocks and a fix. Fast, but it pushes towards title cards, which would break the anti-abstract rule (no floating lists), and it loses the story.

**Choice: 1.** It is the only one where every cause is an action on a thing, and it moves through four distinct sets as the brief asks. The warung frames it at both ends (the question, then the answer) so the film closes where it opened.

## Beat sheet (film seconds; the voice clock is fitted in `tools/timeline.py`)

| # | Time | Set · shots | What we see | Narration |
|---|---|---|---|---|
| 1 | 0–9.5 | **Warung**: wide, then medium on Pak Darto, then close on the sacks | Sacks of rice stacked high in front of Bu Sri's warung. Pak Darto counts three thin notes and frowns; Ujang shrugs. | v1, v2 |
| 2 | 9.5–20.5 | **Sawah**: wide golden field, then medium at the scale, then close on the price board | Many farmers harvest at once and sacks pile up along the dyke. A roadside price board flips from Rp 6.500 to Rp 5.000 /kg (marked *contoh*). Pak Darto puts a sack on the scale and takes a small handful of notes. | v3, v4 |
| 3 | 20.5–31 | **Jalan kampung**: low wide on the tengkulak's truck, then a tracking medium | The tengkulak's truck takes the sack. It passes truck to truck to the market stall, where each hop adds a price tag. The tag at the end is big; the notes in Pak Darto's hand stay small. | v5, v6 |
| 4 | 31–41.5 | **Rumah petani**: medium at the bale-bale, then close on the notes | A fertiliser sack, seed bag, tractor rental slip and a jerrycan each take notes from the stack until it is nearly empty. | v7, v8 |
| 5 | 41.5–52 | **Jalan kampung**, the cooperative barn: wide, medium, close | Farmers carry sacks into GUDANG KOPERASI TANI. Gabah dries on the drying floor and is stored. Later it comes out as 5 kg bags of rice, and the stack of notes grows back. | v9, v10 |
| 6 | 52–60 | **Warung**: medium, then wide | Pak Darto brings the packed rice to Bu Sri's shelf and gets a thick stack; he grins and Ujang jumps. A spanduk between two poles carries the title. | v11 |

**Anti-abstract rule:** every cause, number and step is a thing or an action:
- sacks, a scale, a price board, notes that shrink and grow, a truck, price tags;
- a fertiliser sack, a seed bag, a rental slip, a jerrycan;
- the barn, the drying floor, packed rice;
- the title is on a spanduk, not a floating card.

There are no lists of words in the air.

**Camera:** cuts between scenes and within them (wide, medium, close; `src/shots.js`), not one take. Camera height is near eye level, as in the reference: slightly low and a little wide.

**Sound:**
- **Score:** a light, warm village groove (marimba, bowed vibraphone, shaker, soft kick), ≥ 6 dB under the voice.
- **Foley:** sacks thumping, the scale clunking, the price board flipping, the truck engine, notes rustling, a door, birds over the field.

**Defaults taken (headless, no questions):**
- No storyboard review.
- No owner material: the reference image is for look only, nothing from it is reused, and the names and signs are ours.
- Prices are illustrative and labelled *contoh*.
