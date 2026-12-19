# Writing the Urdu script

## Shape (55–75 s, ~170–230 spoken words in total)
| beat | seconds | job |
|---|---|---|
| `hook` | 0–3 | A Pakistani truth in **one line**, landing inside 2 s. A question, a number, a meme phrase, or a contradiction. No setup before it. |
| `setting` | 3–10 | Who and where, **shown not explained**: a name, a city, one detail ("Islamabad ke kitchen se cake"). New person, new city every video. |
| `action` | 10–30 | The trend or problem playing out, fast. Mix narrator lines with **character dialogue** (2–6 lines). Each line gives a new image. |
| `snap` | 30–36 | The tally or the painful number ("do sau baar price… aur baara cake"). |
| `deadpan` | 36–42 | The comic turn ("Achhi khabar… buri khabar…"). Leave room for a pause (`+0.5`). |
| `yousee` | 42–52 | "Dekho," the one-line insight on why it happens. Still no brand. |
| `dpay` | 52–62 | The answer: DPay named **once**, said as what it does in the story (link → any app → straight to the account → confirmed in seconds). Use BRAND.md facts only. |
| `callback` | 62–66 | The opening image again, flipped (same DMs, now "cake zabardast tha!"). |
| `tag` | 66–70 | 2–4 words, a rhyme or a twist on the hook ("DM nahin… DPay."). It is also the end-card punchline (`FILM.punch`). |

## Language
- Everyday spoken Urdu as Pakistanis text and talk: English loanwords stay English (order, link, screenshot, account, online, app, COD, parcel). Don't force "adaigi" where people say "payment".
- Short sentences. One idea per line. Every line must be readable as one subtitle card (2–9 words).
- Each line is written in **Urdu script** (for the recording) and **Roman Urdu** (the subtitle). The Roman follows common texting spelling: *nahin, hai, kaise, karun, bhej do, yaar, scene, pakka*. Keep it consistent across one video.
- Words to highlight in orange go in `FILM.highlight` (story.ts): the trend word, the pain number, DPay.

## Dialogue (it makes the film feel alive)
- Each speaking character gets an id in `speakers.ts` (tag text, colour, voice). The narrator has no tag.
- 2–6 dialogue lines in a video, short and in character: a buyer ("Price?"), an auntie ("Beta, cash pe bhejna"), a rider ("Bhai, change nahin hai"), Hamza, the DPay-side regular ("Link bhejo, ho jayega").
- The other voices are recorded by the user in ElevenLabs as **separate MP3s, one per speaker**, each with all its lines in script order (VOICE.md).
- Leave a reaction gap after a punchline line: a 5th column `+0.4`.

## Trend hooks (the source of every idea)
Use a NEW one each video (check LEDGER.md):
- **Seasonal:** Eid salami/Eidi, wedding season (salami, mehndi orders), Ramzan iftar orders, 14 August merch, 11.11 / Black Friday / "White Friday" sales, the Cricket World Cup / PSL merch, back-to-school, winter shawl/jacket drops, Muharram (avoid comedy), budget/petrol-price days.
- **Everyday online-selling pain:** "DM for price", fake payment screenshots, COD returns, "parcel wapas", "kal pakka bhej dunga", advance-payment trust, "account number bhejo", "JazzCash pe bhej doon?", 47 apps but no checkout, the "seen" buyer, the bargaining buyer, late-night order maths.
- **Meme formats:** "Achhi khabar / buri khabar", "POV:", "Expectation vs reality", "Nobody: … Pakistani buyer:", "Ye to hum hain", top-5 countdown, "Rate kya hai?", a fake "breaking news" ticker.

## Checklist before sending the script
Before sending a script, check:
- [ ] The hook works with the sound off (it's also a sticker or meme bar).
- [ ] No DPay, logo or product UI before the `dpay` beat.
- [ ] Every product claim is in BRAND.md.
- [ ] At least 2 dialogue lines; every speaker is in speakers.ts.
- [ ] A new trend, city, trade and person versus LEDGER.md.
- [ ] The tag line is 2–4 words and echoes the hook.

## Files
- `shorts/dpay/<id>/script.txt`: the machine format, `beat | who | Urdu | Roman [| +pause]` (template in `templates/voice/script_template.txt`).
- `shorts/dpay/<id>/SCRIPT_TO_RECORD.md`: what the user reads (VOICE.md).
