# DPay cartoon shorts: complete project handoff

Give this whole file to Claude in the new account. It explains the project, everything done so far, every decision the user made, how the pipeline works, every rule, and what to do next.

> **To Claude in the new session:** this file is your full context. Read it, then read `.claude/skills/dpay-urdu-short/SKILL.md` and the files it points to before you change anything. The user wants to carry on as if nothing changed. The next steps are in **section 11**.

---

## 1. Who and what

- **Client product:** **DPay** (dpay.com.pk), a bank-transfer payment gateway for Pakistan, made by DOWNLABS in Lahore. The founder is **Hamza Akmal**. Tagline: **"Direct pay. No delay."**
- **Product facts:** all in `shorts/dpay/RESEARCH.md`, also copied into the skill as `references/BRAND.md`. Voiceovers may only state those facts.
- **Deliverable:** vertical cartoon shorts (1080×1920, 30 fps, about 55–75 s each) for social media.
- **Style:** flat 2D cartoon "bean-head" character cards with ink outlines, in a painted three.js 3D world with ink lines, depth of field, moving cameras and a colour grade, rendered with Remotion.
  - It started from the GitHub skill **cartoon-3d-short** (`mromidev/claude-animated-shorts` @ e3b817b, MIT), installed in `.claude/skills/cartoon-3d-short/`.
  - It is now done with this project's own fork, **dpay-urdu-short** (section 3).
- **Repository:** `muhammad-faizan-ds/3d-animation-videos` (public).
  - The working branch is **`claude/cool-cannon-nok6f6`**. Push only there, and open no PR unless the user asks.
- **Extra link the user added to the repo** (file `more resources`): https://www.freshstack.ai/resources/claude-3d-animation. It is reference material from the user; read it if useful.

## 2. The user's creative rules and decisions (all from the user, keep them)

1. **Indirect marketing.** Open with a Pakistani trend or problem viewers recognise ("ye to hum hain"). DPay arrives only in the last ~10 s as the natural answer.
   - No logo or DPay screen before that.
   - No prices, plans or "sign up now".
2. **Language:** **Urdu voiceover** and **Roman Urdu subtitles**. Key words are highlighted in orange.
3. **Voice:** the user records the voices themselves on **ElevenLabs**. The narrator is **"Hassan – Friendly Urdu Male"**. Claude never makes the voice: a synthetic TTS voice was rejected as "fake and AI".
4. **Workflow per video:**
   1. Claude writes the Urdu script (Urdu script + Roman Urdu) and a recording sheet.
   2. The user records it and uploads the MP3(s).
   3. Claude animates straight to the recording, renders, runs QA, and sends the MP4 (SendUserFile).
5. **Every video must be very different (most important recent feedback).**
   - The user said videos 1–3 felt like one video with small changes: same Karachi street, bikes and buildings, same music family, same look.
   - From video 4 on, everything is new each time: environment, opening, sets, buildings, palette, camera style, look, music.
   - Only the character drawing style and the recurring character stay.
6. **Skill customisation:** the user asked for a modified version of the skill. Their answers when asked:
   - **Scope:** DPay only.
   - **Engagement:** all four options: faster cuts, text and stickers, character dialogue, Pakistani trends.
   - **Characters:** a mix, meaning one recurring face plus new people every video.
   - **Art style:** a mix of both, meaning the same ink-cartoon character family but a different look per video.
7. **Recurring character = "Hamza".**
   - Claude first proposed "Dani"; the user chose to rename him **Hamza** (after the founder).
   - Look: orange jacket (#ff6a1a) with an amber collar, short black hair, warm skin. `HAMZA` in toon.ts, speaker id `hamza`.
   - He appears in the DPay beat of each video as the friend who says "link bhejo".
   - **His ElevenLabs voice is not chosen yet.** Ask the user the first time Hamza has a line, then record the voice name in `references/CAST.md` and in that video's speakers.ts.
8. **Bike shots** (from video 1 feedback): vehicles sit level, not tilted, and are centred in close-ups.
9. **No flicker** (video 1 feedback):
   - no z-fighting (door flicker), so no coplanar faces;
   - no shadow shimmer, so the shadow radius is fixed per camera key.
10. Video 1's main character (Bilal) was drawn to look like the founder from a photo the user shared. He is retired unless the user asks for him.

## 3. The project skill: `.claude/skills/dpay-urdu-short/` (use it for every new video)

A fork of cartoon-3d-short, built for this workflow. The MIT credit is in `LICENSE-original-cartoon-3d-short`. Start with `SKILL.md`, which has the 10-step workflow.

### References (`references/`)
| file | content |
|---|---|
| `BRAND.md` | DPay facts and on-screen brand rules |
| `SCRIPT_URDU.md` | beat shape, language rules, dialogue, trend-hook list, pre-send checklist |
| `ENGAGEMENT.md` | pacing, stickers, characters, phone inserts, end card, sound cues |
| `VARIETY.md` | what must be new every video, what is never reused |
| `LEDGER.md` | a row per video: trend, city, sets, signature piece, palette, light, camera, look, music, people. Append a row before building each new video. |
| `CAST.md` | Hamza, the new-cast rules, the expression/prop/hat kit |
| `VOICE.md` | who records what, the recording-sheet format, make_voice.py |
| `ENGINE.md` | module files, what to edit, toolkit, gotchas |
| `QA.md` | stills check, qa.py, flicker, privacy, sending |

**Beat shape:** hook (≤2 s) → setting → action (with dialogue) → snap → deadpan → yousee → dpay → callback → tag. About 170–230 words, 55–75 s.

### Templates (`templates/`)
**`engine/`** is copied into every new video module. The files edited per video are:
- `places.ts` and `set.ts`: built from scratch every video, using `kit.ts` / `paint.ts` primitives only.
- `story.ts`, `cast.ts`, `speakers.ts`.
- `screens.ts`: SHOP and VIDEO_SCREENS.
- `toon.ts`: new outfits.
- `lights.ts` / `grade.ts`: new presets.

`beats.ts` and `subs.json` are generated by make_voice.py.

The engine also provides:
- **`story.ts`:**
  - `FILM` = look, tagline, punch, highlight words, end-card colour.
  - `STICKERS`: kinds word / tag / arrow / meme / stamp; animations pop / slam / wiggle / slide.
  - `T = {...BEATS}`: the timing follows the voice automatically.
- **`look.ts`:** six art-direction looks: ink, paper, halftone, neon, pastel, vhs. Verified visually; they look clearly different.
- **`Short.tsx`:**
  - subtitles with coloured speaker name tags
  - the sticker layer, drawn above the phone insert
  - the look overlay: tint, texture, vignette
  - the phone insert
  - the end card: lockup, "Direct pay. No delay.", FILM.tagline, FILM.punch, the dpay.com.pk pill
- **`cast.ts`:** automatic lip-sync while a speaker's words play (`speaker` in Who).
- **`screens.ts`:** DPay screens `link`, `pay0/1`, `confirm0/1`.

**`voice/`:**
- `script_template.txt`: format `beat | who | Urdu | Roman [| +pause]`.
- `make_voice.py` takes either one MP3 per speaker (`voice/<who>.mp3`) or one `voice/all.mp3` with every voice in order. It:
  - runs Whisper (cached),
  - splits the words into lines,
  - builds `voice.wav`,
  - writes `subs.json` and `beats.ts`,
  - copies both into the module.
- `whisper_words.py`: the Whisper helper.
- Tested on video 3's real recording.

**`audio/`:**
- `dsp.py` and `instruments.py` are from the original skill.
- `sfxlib.py`: SFX including whoosh, ping, blip, typing, vine_boom, record_scratch, cash_register, crowd_gasp, coin, stab, boing and others; ambience beds (street, room, night, bazaar); and `master()`, which targets −14 LUFS / −1 dBTP.
- `scorelib.py`: six music palettes (desi, lofi, chip, dhol, synth, qawwali) with sections hook / groove / low / stop / warm / lift / end.
- `sound_template.py`: becomes the per-video `sound.py`, where you set PALETTE, SECTIONS, BEDS and CUES.
- Tested: the master came out at −14.2 LUFS, −1.0 dBTP.

**`tools/`:**
- `new_video.sh <id> <CompName>`: scaffolds the module, public assets and `shorts/dpay/<id>/`, adds the gitignore line for the voice MP3s, and registers the video in Root.tsx.
- `stills.sh <Comp> <abs.png> frames…`: half-size stills plus a contact sheet.
- `sheet.py`: builds contact sheets.
- `render.sh <Comp> <out.mp4>`: full render.
- `qa.py <mp4> <dir> [gap]`: format, loudness, pacing gaps > 4 s, black frames, sheets every 3 s.

**Smoke test (passed):**
- scaffold → tsc → stills of every look → an 8.8 s full render → qa.py
- The test scaffold was removed afterwards.

### New-video quick start
```bash
bash .claude/skills/dpay-urdu-short/templates/tools/new_video.sh <id> <CompName>
```
Then:
1. Write `shorts/dpay/<id>/script.txt` and `SCRIPT_TO_RECORD.md`, and send them.
2. Build the sets while waiting.
3. When the MP3s arrive:
   ```bash
   cd shorts/dpay/<id> && python3 make_voice.py
   ```
4. Time story/cast to `T`.
5. Make the sound:
   ```bash
   python3 audio/sound.py voice/voice.wav ../../../video/public/<id>/audio.wav
   ```
   Run this from `shorts/dpay/<id>`.
6. Stills, then a background render, then qa.py, then send the MP4.

## 4. Hard constraints (repo and safety)

- The repo is **public**. Never commit:
  - the original skill's reference frames (`.claude/skills/cartoon-3d-short/references/frames/` and `sheets/`, which are gitignored);
  - the user's voice recordings. There is a gitignore line per video folder: `shorts/dpay/*/voice_el/*.mp3` for old videos, and `shorts/dpay/<id>/voice/*.mp3`, which new_video.sh adds.
- `*.wav`, `out/` and `node_modules/` are gitignored.
- No model IDs in commits or code. Follow the new session's own commit-attribution rules.
- Never put the user's private details in files, commits or outside services.

## 5. Videos so far

| # | Title | Module / Composition | Output | Status |
|---|---|---|---|---|
| 1 | "The Parcel That Came Home": COD returns; Bilal in Karachi sells phone cases | `video/src/videos/parcel/` / `ParcelShort` | `video/out/parcel_v2.mp4` | Done and sent, with the user's fixes: real voice, level centred bike, door flicker at 14–15 s, 22–24 s and 1:02–1:04 |
| 2 | "Screenshot Bhej Diya": fake payment screenshots; Hira, a Lahore bootmaker near Anarkali | `shot/` / `ScreenshotShort` | `video/out/screenshot_v1.mp4` (73.9 s, −14.2 LUFS) | Done and sent |
| 3 | "A Nation That Pays by Phone… Except Online": Asad, Sana, a COD rider, chai QR, Nani's Eidi, Raast | `phone/` / `PhoneShort` | `video/out/phone_v1.mp4` (71.8 s, −14.2 LUFS) | Done and sent |
| 4 | **"DM for Price"** | `dm/` / `DmShort` | none yet | **In progress, waiting for the user's recording (section 6)** |

- Sources per video are in `shorts/dpay/<parcel|screenshot|phone|dm>/`: `script.txt`, `make_voice_el.py`, `audio/sound.py`, `voice_el/subs.json`, `words_raw.json`.
- Series rules, the older scripts and the backlog are in `shorts/dpay/SCRIPTS.md`.
- **Videos 1–3 were made before the new skill.** They use the old layout with a shared `city.ts` street.
- MP4s and WAVs are not in the repo. The user has the three MP4s. The original MP3 recordings are not in the repo either; ask for a re-upload if a video must be redone.
- **Open item, Google Drive upload:** the user asked to upload video 2 to their Drive folder: https://drive.google.com/drive/folders/1XnqZAkUEAG-06P_VEyXP8A0j2PjPEFyp
  - It failed because the Drive connector only takes files up to about 7 MB, and the MP4s are 54–60 MB.
  - Options: a compressed copy under the limit (lower quality), or the user uploads it.
  - Offer these again.

**Backlog ideas:** Eid / wedding salami going digital, the 11.11 / Black Friday sale rush, plus the trend list in `references/SCRIPT_URDU.md`.

## 6. Video 4, "DM for Price": current state

Started before the skill existed. It lives in `video/src/videos/dm/` with the older layout:
- the provisional `T` beat table in story.ts,
- `make_voice_el.py`-style voice tools.

Two ways to finish it:
- **(a) As it is:** follow the old voice steps (section 8).
- **(b) Port it onto the skill:** copy the engine files `Short.tsx`, `look.ts`, `cast.ts` helpers, `kit.ts`, `paint.ts`, `build.ts`, `beats.ts` into it; keep its set/places/cast/story; convert `script.txt` to the new format; use make_voice.py. That gains stickers, name tags and lip-sync.

Either is fine. (b) is preferred if the script gets dialogue lines.

### Script
Written and sent to the user. It's in `shorts/dpay/dm/script.txt`, and in readable form in `SCRIPT_TO_RECORD.md`: 195 words, ~60 s, narrator only.

| Beat | Roman Urdu |
|---|---|
| hook | "Pakistan ka sab se mashhoor price tag… koi number nahin hai. / Woh hai: 'DM for price.'" |
| setting | Mehak, a home baker in Islamabad; her whole business is one Instagram page. |
| action | She posts a cake photo with "DM for price" → "Price?" "Price plz" "Kitne ka hai?" → she answers each → says the rate → "Seen" → those left ask "Payment kaise karun?" → account number, transfer, screenshot… → half of them vanish. |
| snap | 2 a.m. tally: 200× "price?"… and 12 cakes. |
| deadpan | "Achhi khabar: sab ne poocha. Buri khabar… sab ne sirf poocha." |
| yousee | The buyer is ready the moment he asks the price; every extra step lets his thumb scroll away. |
| dpay | Now Mehak puts a DPay link with every cake: price up front, pay from any app straight into her account, DPay confirms the order in seconds. |
| callback | Her DMs are still full, but now everyone writes "Cake zabardast tha!" |
| tag | "DM nahin… DPay." (also the end-card punchline) |

### Built so far (all new, nothing from the old city)
- **`places.ts`:**
  - kitchen at KX=200, house at HX=400, inbox at IX=−300
  - MEHAK_AT, CAKE_AT, CLOCK_AT, TAG_AT
  - `GATES_Z=[46,60,74,88]`
  - `GATE_TEXT` is reversed because the buyer walks toward the lens: `["Screenshot","Transfer","Account number","Reply ka intezaar"]`
- **`set.ts`, three sets:**
  1. **Mehak's kitchen at night:**
     - room: terracotta/cream checker floor, white tiles with a teal star motif, mint cabinets with brass handles
     - appliances: gas hob with a red kettle, a glowing oven, a mixer, a fridge covered in order slips with an "ORDERS" board
     - shelves: jars, pink "Mehak's Bakes" boxes, a wall clock at 2:00
     - island: a two-tier pink strawberry cake, a bowl and whisk, flour, a piping bag, a phone on a tripod
     - lighting: a ring light, a green pendant lamp, fairy lights
     - a window onto the Margalla hills with pink curtains; a dark hallway door
  2. **Islamabad house at night:**
     - a white two-storey house with lit windows (the kitchen window is KWIN), a balcony, a porch light
     - a boundary wall with a black gate and bougainvillea
     - pines, lamp posts, asphalt
     - the Margalla hills backdrop with lights, a moon and stars
  3. **The inbox world:**
     - a violet floor with a rounded-square grid and a glowing lane
     - towers of extruded 3D chat bubbles ("Price?", "Price plz", "Kitne ka hai?", "PP", "Rs 4,500", "Seen"…)
     - a giant swinging kraft price tag "DM for price / Rs ???" (`tagSwing`)
     - a neon "Seen ✓✓" sign, four coloured gates, stars
- **Lights / grades:** `kitchen` (warm), `out` (moonlight), `neon` (lavender/pink).
- **`toon.ts`:** MEHAK (mustard kurta, pink dupatta), ALI (teal shirt, wavy hair), BUYERS.
- **`screens.ts`:** fx cards fxHeart, fxTyping, fxSwipe, fxCake, fxSign.
- **`story.ts` (11 shots):**
  1. inbox crane-down to the tag
  2. house push-in to the kitchen window
  3. kitchen wide → MS + profile insert → cake CU + photo flash → post insert
  4. inbox lane race
  5. kitchen replies, "Rs 4,500", dazed
  6. inbox Seen sign, crowd, "Payment kaise karun?", the gates, half vanish
  7. 2 a.m. clock → x200 → cake x12
  8. inbox crowd with "?"
  9. kitchen deadpan CU
  10. Ali walks through the four gates, mood drops, typing dots, thumb swipe
  11. kitchen DPay inserts → laugh and thumbs-up → hearts and "Cake zabardast tha!"
- **Composition:** `DmShort` / `DM_FRAMES`, end card "DM nahin… DPay.", lavender card. `npx tsc --noEmit` passes.

### Stills reviewed (frames 60, 180, 220, 300, 380)
- The hook and the tag read well.
- The house exterior is flat: show more hills and moon, a lamp-light pool, bougainvillea and pines in frame.
- The kitchen reads too pink and washed out: tune the light/grade so the mint cabinets read.
- Frames past 380 (shots 4–11) are unchecked.

### Still to do for video 4
- Phone screen states in `dm/screens.ts`:
  - `profile0`: Insta profile "mehaks.bakes"
  - `post0/1`: post with "DM for price", then comments flooding
  - `how0`: chat "Payment kaise karun?" + account number
  - `link0`: DPay "Order now · Rs 4,500" link
  - `pay0/1`, `confirm0/1`
- Fix the pink kitchen and the flat exterior.
- When the voice arrives: subs, retime T, sound.py (a new music palette, NOT desi; e.g. lofi or synth; and new SFX), stills, render, QA, send.
- Add the LEDGER row's music and look.

## 7. Render and stills (environment notes)

- Headless Chromium with SwiftShader GL. In the cloud container the browser is at:
  ```
  /opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
  ```
- A full render takes about 1.5–2 h for 70 s; run it in the background. The skill's `render.sh` has the flags: `--gl swangle --concurrency 3 --crf 18 --audio-codec aac --audio-bitrate 256k --timeout 300000`.
- For stills, use `stills.sh`: `--scale 0.5 --props='{"post":{"audio":false}}'`.
- Python needs: `openai-whisper` and/or `faster-whisper`, numpy, scipy. ffmpeg is required.
  - In a fresh container, run `pip install openai-whisper` and `npm install` in `video/`.

## 8. Old pipeline (videos 1–4 as they are)

- **Voice:**
  1. `voice_el/voice.mp3`
  2. `python3 tools/whisper_words.py voice.mp3 words_raw.json`
  3. `make_voice_el.py`, whose `CHUNKS = [(beat, roman, n_whisper_words)]` follows the actual read and snaps to silencedetect pauses (LEAD 0.25 s)
  4. → `subs.json` + `voice.wav`; copy subs.json into the module. Frame = 30 × seconds.
- **Sound:**
  - `shorts/dpay/<v>/audio/sound.py <voice.wav> <out.wav>` (old desi score, SFX, ambience) → `video/public/<module>/audio.wav`
  - The old scripts import the DSP from `.claude/skills/cartoon-3d-short/templates/audio/`.
- **Module layout:** story.ts / cast.ts / toon.ts / screens.ts / world.ts / lights.ts / grade.ts / set.ts or city.ts / Short.tsx.
  - Composition IDs in Root.tsx: ParcelShort, ScreenshotShort, PhoneShort, DmShort, plus Test and Sheet.

## 9. Bug lessons (keep applying)

- Subtitles sit at y≈1240–1480 of 1920. Keep faces, fx, stickers and important phone UI out of that band; phone UI below y≈1060 is hidden.
- No emoji in canvas text.
- No coplanar faces (flicker). Fix the shadow radius per camera key.
- Character cards are billboards: walks go toward or away from the lens.
- Vehicles sit level and are centred in close-ups.
- Check stills before any full render. Check every flagged pacing gap.

## 10. How to talk to this user

- The user writes casually, often by voice dictation, in English with some Urdu.
- They expect Claude to work autonomously, send the MP4 when done, and keep replies short.
- They sometimes ask "how long will it take": a full render is about 2 hours.
- They are happy to answer short multiple-choice questions when a real decision is needed.

## 11. Next steps (in order)

1. **Video 4:** ask the user for the ElevenLabs "Hassan" recording of `shorts/dpay/dm/SCRIPT_TO_RECORD.md`, if not uploaded yet.
   - Meanwhile: build the dm phone screens, fix the pink kitchen and the flat exterior, check stills of shots 4–11.
   - Decide whether to port it onto the skill (section 6).
2. When the voice arrives, finish video 4 (voice → T → sound with a non-desi palette → stills → render → QA → send). Then commit and push, and complete its LEDGER row.
3. **Videos 5+:** use the dpay-urdu-short skill end to end. Pick a new trend from the backlog or the trend list, and fill a LEDGER row that differs on every axis. Include 2–6 dialogue lines and Hamza in the DPay beat (ask the user which ElevenLabs voice Hamza uses, the first time).
4. Offer the Google Drive options again (section 5).
