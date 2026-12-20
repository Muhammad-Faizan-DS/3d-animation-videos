# Variety: every video is a new film

The user's words: *"each and every video needs to be different, like no reused assets in any one."* The characters'
drawing style (and the recurring face, Hamza) stays; DPay overlay colours stay consistent while the scene changes.

## What must be new every video
| axis | examples | where |
|---|---|---|
| **World / sets** | a kitchen, a rooftop, a wedding hall, a cricket ground, a train, the inside of a phone, a bazaar at Chand Raat, a hostel room, a mountain dhaba | `set.ts` (built from scratch with kit.ts), `places.ts` |
| **City / region** | Karachi, Lahore, Islamabad, Peshawar, Quetta, Multan, Hyderabad, Faisalabad, Sialkot, Gilgit, Murree… | set dressing, signage, `story.ts` sky |
| **Time / weather** | morning fog, noon heat, golden hour, monsoon rain, night neon, winter haze | `lights.ts` + `grade.ts` new preset names |
| **Environment palette** | 3–4 dominant colours that no other video used as its main colours | set textures, lights, FILM.cardBg |
| **Opening image** | never two openings in the same kind of place or with the same camera move | CAMS for shot 1 |
| **Camera language** | pick 2 signature moves: crane-down, whip-pans, one-take dolly, top-down, dutch angles, phone-POV, split screen, fake security cam | `story.ts` CAMS helpers |
| **Signature set piece** | one big memorable thing built only for this film (the swinging price tag, a parcel mountain, a giant phone you walk into) | `set.ts` |
| **Look** | ink / paper / halftone / neon / pastel / vhs, never the same as the previous video | `FILM.look` (look.ts) |
| **Music palette** | desi / lofi / chip / dhol / synth / qawwali, plus a new key and bpm | `sound.py` PALETTE, KEY, BPM |
| **Trade + people** | a new seller's trade (baker, tailor, phone-case seller, bootmaker…) and new outfits | `toon.ts` new Outfit constants |
| **Hook format** | question, number, "POV", "Expectation vs reality", "Breaking news", countdown… | script |

## Never
- Copy or import another video's `set.ts`, `places.ts`, `cast.ts` or `story.ts`. The engine (`templates/engine`) is the only shared code.
- Re-use a building, street, room, vehicle model or landmark from an earlier video, even recoloured. A motorbike or a rickshaw may appear again only if it is rebuilt with a new design for the new world.
- Re-use the previous video's look, music palette, or opening shot type.

## How
1. Before building, write the new LEDGER.md row and compare it with **all** earlier rows: every column must differ from the last 3 videos, and world/signature piece from all of them.
2. Build sets from `kit.ts` primitives (box, cyl, sph, roundRect, extrude, signPanel, stars, backdrop) and `paint.ts` painters (checkerTex, plasterTex, stripeTex, textTex, or new canvas painters written for this video).
3. After the first stills, put one frame of this video next to one frame of the previous video. If a stranger could mistake one for the other, change the world or the palette.

## Compose for each episode

Run `python3 .claude/skills/dpay-urdu-short/templates/audio/themes.py <id> <preview-directory>` from the repo root. Listen to all three WAVs and compare against past hooks and the batch. Set CHOICE in the generated sound.py. The ID keeps rerenders stable. If all feel familiar, change the theme ID in both commands or compose a fresh melody manually. Check the actual tune and rhythm, since a unique ID alone cannot guarantee a unique sound.

Match the story and stage. Try a playful quick riff for discovery, sparse warm keys under a walkthrough, or a steady confident pulse under proof. Change the section order, breaks and instrumentation around the voice and edits. Never recycle a backing track or rely on pitch and speed changes. Keep the lead clear of speech. In LEDGER record stage, theme ID, choice, instrument family, key, BPM, opening rhythm and arrangement for future comparisons.
