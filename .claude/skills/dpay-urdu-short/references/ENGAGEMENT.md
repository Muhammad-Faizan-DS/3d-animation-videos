# Engagement checklist (plan it in story.ts before building)

## Pace
- **Hook in under 2 s:** the first frame already shows something odd or funny, with a meme bar or sticker carrying the hook text, so it works muted.
- **A visual change every 2–4 s:** a cut, a camera key change (push, whip, orbit), a sticker, a phone insert or an fx pop. `qa.py` flags any gap over 4 s; fix every flag except calm moments on purpose (deadpan, max one).
- **Cut on the word:** put CAMS `cut: true` keys on the frame of a stressed word (subs.json `w` gives word start times). Cuts on silence feel slow.
- **Shot count:** 25–45 camera keys in 60–70 s; 8–14 shots (worlds/angles).
- **The deadpan:** one deliberate hold (2–3 s) with a record scratch or a stop in the music (`"stop"` section). It works because everything around it is fast.

## Text and stickers (story.ts STICKERS)
| kind | use |
|---|---|
| `meme` | a top bar caption with the hook / "POV:" / "Expectation vs reality" |
| `word` | a slammed big word on a punch ("200x", "SEEN", "GHAIB") |
| `tag` | a label on a person or thing ("Buyer #47", "2:00 AM") |
| `arrow` | point at the detail the narrator names |
| `stamp` | "PAID ✓", "RETURN", "FAKE" |
- One every 3–6 s at most; one on screen at a time (two only when it's a joke pair).
- Never in the subtitle band (y 1240–1480) or over a face. Keep x within 120–960.
- Every `slam` gets a sound cue (stab / vine_boom), every `pop` a blip.

## Characters
- Talking characters lip-sync automatically (cast.ts `lip()`; pass `speaker` in Who). Their subtitles get a coloured name tag.
- Expressions change on beats: give each character at least 3 expressions over the film.
- Reaction shots: after a line that lands, a CU of the listener (shock / dazed / laugh).

## Phone inserts (story.ts PHONE)
- 2–4 per video; each one 2–4 s. The world behind is defocused automatically.
- Before the `dpay` beat: other apps' UI (chat, Insta, bank app), never DPay.
- In the `dpay` beat: `link` → `pay0` → `pay1` → `confirm0` → `confirm1`, with SHOP values for this story.

## The end card
- The lockup, "Direct pay. No delay.", `FILM.tagline` (optional), `FILM.punch` (the tag line), "dpay.com.pk". `FILM.cardBg` matches the film's palette.

## Sound (sound.py)
- A whoosh on every hard cut, a blip on every phone state change, a sting on every sticker slam, ambience that changes with the set.
- Music: `hook` (sparse riff) → `groove` → `low` / `stop` → `warm` (the yousee) → `lift` (the DPay turn, major) → `end`.
