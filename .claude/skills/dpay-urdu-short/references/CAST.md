# Cast

## The recurring face: **Hamza** (`HAMZA` in toon.ts, speaker id `hamza`)
A friendly young DPay-side regular who turns up in the `dpay` beat of every video: the friend, cousin, neighbour or
shopkeeper who says "link bhejo". Orange jacket (#ff6a1a, the brand orange) with an amber collar, short black hair, warm skin.
- The **only** character who appears in more than one video. Same outfit always, so viewers learn the face.
- Hamza never explains the product like an ad. One or two short lines, in character ("Bas link bhej do, yaar.").
- Hamza's voice is recorded by the user (a different ElevenLabs voice from Hassan, kept the same every video; write its name into speakers.ts `voice` once chosen).
- The user named him Hamza (after the founder, Hamza Akmal). Keep the name and outfit fixed.

## Everyone else is new every video
- New hero (the seller), new buyer(s), new extras. Define new `Outfit` constants in the video's `toon.ts` with new colours. Never re-use a hero from an earlier video.
- Vary: gender, age (kid / adult / auntie / uncle builds), region (topi, dupatta, cap, helmet, hair styles), skin tones (SKINS + new), clothes that fit the city and season.
- The founder-like character (Bilal, video 1) is retired unless the user asks for him.

## Drawing kit (toon.ts)
- **Expressions:** neutral, stern, grin, laugh, whistle, nervous, shock, relief, relief_open, dazed, pained, smile, smile_closed, lick, talk, talk_open. Give each main character ≥3 over a film.
- **Props:** phone, phoneEar, parcel, cash, cashOut, thumb, shrug, no, arms, icecream, hammer, knock. Add new props for the new trade (draw them in toon.ts; they are part of this video only).
- **Hats / hair:** short, wavy, hair, dupatta, topi, cap, helmet, bonnet, tophat, shako. Add new ones freely.
- **Lip-sync:** `person(..., { speaker: "hero" })` animates the mouth while that speaker's words are playing (from subs.json).
- **Billboards:** cards always face the camera. Walks should go toward or away from the lens, not sideways.
