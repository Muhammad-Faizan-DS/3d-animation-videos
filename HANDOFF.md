# DPay cartoon shorts: complete project handoff

Give this whole file to Claude in the new account. It explains the project, everything done so far, how the pipeline works, every rule, and what to do next.

> **To Claude in the new session:** this file is your full context. Read it, then read the files it points to before you change anything. The user wants to carry on as if nothing changed. The next step is in **section 9**.

---

## 0. NEW: the project skill `dpay-urdu-short` (use it for every video from now on)

`.claude/skills/dpay-urdu-short/` is a fork of cartoon-3d-short made for this workflow. Start with its `SKILL.md`.
- **Urdu-first scripts** with character dialogue: `references/SCRIPT_URDU.md`, `templates/voice/script_template.txt` (`beat | who | Urdu | Roman [| +pause]`).
- **The user records the voices** (narrator: ElevenLabs "Hassan"; one MP3 per character, or one `all.mp3`): `make_voice.py` cuts them, writes subs.json + beats.ts (T comes from the voice automatically): `references/VOICE.md`.
- **Engagement:** stickers and meme bars (`STICKERS`), speaker name tags and lip-sync, faster cuts, a pacing check in `tools/qa.py`: `references/ENGAGEMENT.md`.
- **Every video different:** an engine/kit with primitives only, a new `set.ts` every video, art-direction looks (`FILM.look`: ink, paper, halftone, neon, pastel, vhs), six music palettes (`scorelib.py`: desi, lofi, chip, dhol, synth, qawwali), and a ledger of what's used: `references/VARIETY.md`, `references/LEDGER.md`.
- **Characters:** the recurring DPay-side face **Dani** (orange jacket; the name was proposed by Claude, so confirm it with the user) plus a new cast every video: `references/CAST.md`.
- **Scaffold a new video:** `bash .claude/skills/dpay-urdu-short/templates/tools/new_video.sh <id> <CompName>`.
- **Video 4 (dm)** was started before the skill existed; it lives in `video/src/videos/dm/` with the old layout. Finish it as it is, or port it (copy the engine files over and keep its set/places/cast/story).

## 1. Who and what

- **Client product:** **DPay** (dpay.com.pk), a bank-transfer payment gateway for Pakistan, made by DOWNLABS in Lahore. The founder is Hamza Akmal. Tagline: **"Direct pay. No delay."** All product facts are in `shorts/dpay/RESEARCH.md`; voiceovers may only use those facts.
- **Deliverable:** vertical (1080×1920, 30 fps) cartoon shorts of about 55–75 s each, for social media.
- **Style:** the **cartoon-3d-short** skill (installed from GitHub `mromidev/claude-animated-shorts` @ e3b817b into `.claude/skills/cartoon-3d-short/`): flat 2D cartoon "bean-head" character cards with ink outlines, standing in a painted three.js 3D world with ink lines, depth of field, gliding cameras and a colour grade, rendered with Remotion.
- **Repository:** `muhammad-faizan-ds/3d-animation-videos` (public). The working branch is **`claude/cool-cannon-nok6f6`**. Push only there, and open no PR unless the user asks.

## 2. The user's creative rules (all from the user, keep them)

1. **Indirect marketing.** Don't introduce the product directly. Open with a Pakistani trend or problem that viewers recognise ("this is literally us"), and bring DPay in only at the end as the natural answer.
2. **Language:** an **Urdu voiceover** with **Roman Urdu subtitles**. Key words are highlighted in orange in the subtitles.
3. **Voice:** the user records the voiceover themselves on **ElevenLabs, voice "Hassan – Friendly Urdu Male"**, and uploads the MP3. A synthetic TTS voice was rejected as "fake and AI" and is not used any more.
4. **Workflow per video:**
   1. Claude writes the Urdu script (Urdu plus Roman lines, about 195–230 words).
   2. The user records it and uploads the MP3.
   3. Claude animates straight to the recording; there is no timemap. Whisper gives word timings and subtitle chunks.
   4. Claude renders and sends the MP4.
5. **NEW (latest feedback, very important):** *"Each video must be very different."* The first three videos reused the same Karachi street, bikes and buildings, so they felt like one video with small changes. **From video 4 on, build every video's world from scratch**: new environments, new starting points, new set pieces, new compositions. Characters may stay consistent (the same toon style and cast drawing code). Do **not** reuse the old city or street set, the bikes or the old buildings.
6. Video 1's main character (Bilal) was drawn to look like the founder, from a photo the user shared.
7. **Bike shots:** the bike must sit level, not tilted, and be centred in close-ups. This was a user-reported bug in video 1 and is fixed.
8. **No flicker:** no z-fighting or door flicker, and no shadow shimmer. This was also a user-reported bug in video 1 and is fixed: no coplanar faces, and the shadow radius is fixed per camera key.

## 3. Hard constraints (repo and safety)

- The repo is **public**. Never commit:
  - the skill's reference frames (`.claude/skills/cartoon-3d-short/references/frames/` and `sheets/`, which are gitignored), or
  - the user's voice recordings (`shorts/dpay/*/voice_el/*.mp3`, which are gitignored per video folder). Add a new ignore line for every new video folder.
- `*.wav`, `out/` and `node_modules/` are gitignored.
- Never put model IDs in commits or code.
- Commit messages in this project end with:
  ```
  Co-Authored-By: Claude <noreply@anthropic.com>
  ```
  The new session's own attribution rules take precedence.
- Never upload private details to outside services.

## 4. Videos so far

| # | Title (script) | Module | Composition | Output | Status |
|---|---|---|---|---|---|
| 1 | "The Parcel That Came Home" (COD returns; Bilal in Karachi sells phone cases) | `video/src/videos/parcel/` | `ParcelShort` | `video/out/parcel_v2.mp4` | Done and sent, with the user's fixes (voice, level bike, door flicker at 14–15 s, 22–24 s and 1:02–1:04, centred bike) |
| 2 | "Screenshot Bhej Diya" (fake payment screenshots; Hira, a Lahore bootmaker near Anarkali) | `video/src/videos/shot/` | `ScreenshotShort` | `video/out/screenshot_v1.mp4` (73.9 s, −14.2 LUFS) | Done and sent |
| 3 | "A Nation That Pays by Phone… Except Online" (Asad the kurta seller, Sana the buyer, COD rider, chai QR, Nani's Eidi, Raast) | `video/src/videos/phone/` | `PhoneShort` | `video/out/phone_v1.mp4` (71.8 s, −14.2 LUFS) | Done and sent; the user had no change requests, only the general "make them different" feedback |
| 4 | **"DM for Price"** | `video/src/videos/dm/` | `DmShort` | — | **In progress (see section 6)** |

The sources for each video are in `shorts/dpay/<parcel|screenshot|phone|dm>/`:
- `script.txt`
- `make_voice_el.py`
- `audio/sound.py`
- `voice_el/subs.json` and `words_raw.json`

The scripts, the series rules, the backlog and the fact sources are in `shorts/dpay/SCRIPTS.md`.

**Note:** `video/out/*.mp4` and all WAVs are gitignored, so they are **not** in the repo. The user already has the three MP4s. The user's original MP3 recordings are also not in the repo, so re-upload them if a video has to be re-rendered.

**Open item, Google Drive upload:** the user asked to upload video 2 to their Drive folder (https://drive.google.com/drive/folders/1XnqZAkUEAG-06P_VEyXP8A0j2PjPEFyp). It failed because the Drive connector only accepts files up to about 7 MB, and the MP4s are 54–60 MB. Offer either a compressed copy under 7 MB, or that the user uploads the files themselves. The user never answered.

**Backlog of ideas** (from SCRIPTS.md):
- Eid / wedding salami going digital
- 11.11 / Black Friday sale rush ("DM for price" is now video 4)

## 5. How the pipeline works

### Stack
- Remotion 4, `@remotion/three`, three 0.170, react-three-fiber and postprocessing.
- The post chain: ink pass → lens blur (DOF) → bloom → neutral tone map → grade.

### Render
Headless Chromium with SwiftShader GL. In the cloud container the browser is at:
```
/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
```
Full render (about 2 h for 72 s; run it in the background):
```bash
cd video && npx remotion render src/index.ts DmShort out/dm_v1.mp4 --browser-executable <chrome> --gl swangle --concurrency 3 --crf 18 --audio-codec aac --audio-bitrate 256k --timeout 300000 --log=error
```

### Test stills
`tools/stills.sh <Composition> <abs_out.png> f1 f2 …` renders half-size stills and builds a contact sheet with `tools/sheet.py`. Check the sheets visually before any full render.

### Module layout
Each video is its own folder under `video/src/videos/<name>/` and is registered in `video/src/Root.tsx`.

| File | What it holds |
|---|---|
| `story.ts` | The timeline: the `T` beat table (video 4) or frame numbers, SHOTS (id, frames, light, set), camera keys (`CAMS`: hold/dolly/drift/cut/glide), KICKS (camera shake), DOF focus, and `PHONE` inserts (crisp phone-UI overlays keyed by a state string; the bump effect happens only when the state's letter prefix changes) |
| `cast.ts` | `stage(id, f, cam)` returns the people cards (`person()` with expression, prop, look, facing, and walking via `walk` phase) and fx cards (`pop()`, `beside()`) for each shot |
| `toon.ts` | All character drawing (canvas). Outfits are constants such as `MEHAK`, `ALI`, `BUYERS`, `ASAD`, `SANA`. Expressions: neutral, stern, grin, laugh, nervous, shock, dazed, pained, smile, smile_closed, and more. Props: phone, thumb, cash, cashOut, parcel, no, knock, shrug, arms |
| `screens.ts` | Phone-UI screens (`screen(g, state)`, a 640×1240 canvas) and fx card painters (fxBubble, fxCount, fxPaid, fxHeart, fxTyping, fxSwipe, fxCake, fxSign, …) |
| `world.ts` | The three.js scene: sky dome, a camera-relative "sun" frozen per shot, the light rig, the cast pool |
| `lights.ts`, `grade.ts` | Light and grade presets per light name |
| `set.ts` (video 4) or `city.ts` (videos 1–3) | Set geometry: a Batch of merged meshes, painted canvas textures, `lam()` toon materials, emissive `glow()` materials |
| `Short.tsx` | The composition: post chain, subtitles (`subs.json`, the HL highlight regex), the PhoneInsert overlay, the end card (DPay lockup, "Direct pay. No delay.", a per-video tagline, the "dpay.com.pk" pill) and `<Audio src="<module>/audio.wav">` |

Assets are in `video/public/<module>/`: `dpay-lockup-en.png`, `dpay-mark.png` and `audio.wav`. Brand files are in `shorts/dpay/brand/`.

### Voice
1. Save the user's MP3 as `shorts/dpay/<v>/voice_el/voice.mp3`.
2. Run `python3 tools/whisper_words.py voice.mp3 words_raw.json` (Whisper "medium", language ur, word timestamps). The pip packages `openai-whisper` and `faster-whisper` were installed.
3. Copy `make_voice_el.py` from the previous video. It has a `CHUNKS = [(beat, roman_text, n_whisper_words), …]` list that follows the **actual read**, not the script. It asserts that every word is used, snaps chunk ends to ffmpeg silencedetect pauses (−38 dB, 0.1 s), adds LEAD 0.25 s, and writes `voice_el/subs.json` and `voice_el/voice.wav`.
4. Tune the word counts until the assertion passes. Copy `subs.json` into the module folder.
5. Time the film to `subs.json`: frame = 30 × seconds.

### Sound
`shorts/dpay/<v>/audio/sound.py <voice.wav> <out.wav>` uses the skill's DSP (`.claude/skills/cartoon-3d-short/templates/audio/dsp.py` and `instruments.py`). It synthesises everything itself:
- a desi-style score (plucked rabab-like lead, tabla, pad, a glock in the DPay part), ducked under speech
- SFX cues at film frames
- ambience

It masters to **−14 LUFS, −1 dBTP**, 48 kHz. Copy the result to `video/public/<module>/audio.wav`.

### QA before sending
1. Run `ffprobe` on the output.
2. Check loudness with ebur128 (about −14 LUFS).
3. Extract frames every few seconds and look at a contact sheet.
4. Send with status "proactive".

## 6. Video 4, "DM for Price": current state

### Script
Written and sent to the user. It is in `shorts/dpay/dm/script.txt` and in a readable form in `SCRIPT_TO_RECORD.md`: 195 words, about 60 s. Beats:

| Beat | Roman Urdu |
|---|---|
| hook | "Pakistan ka sab se mashhoor price tag… koi number nahin hai. / Woh hai: 'DM for price.'" |
| setting | Mehak, a home baker in Islamabad; her whole business is one Instagram page. |
| action | She posts a cake photo, writes "DM for price" → "Price?" "Price plz" "Kitne ka hai?" → she answers each one → tells the rate → "Seen" → those left ask "Payment kaise karun?" → account number, transfer, screenshot… → half vanish. |
| snap | 2 a.m. tally: 200× "price?"… and 12 cakes. |
| deadpan | "Achhi khabar: sab ne poocha. Buri khabar… sab ne sirf poocha." |
| yousee | The buyer is ready the moment he asks the price; every extra step (waiting for a reply, account number, transfer, screenshot) lets his thumb scroll away. |
| dpay | Now Mehak puts a DPay link with every cake: price up front, pay from any app straight into her account, and DPay confirms the order in seconds. |
| callback | Her DMs are still full, but now everyone writes "Cake zabardast tha!" |
| tag | "DM nahin… DPay." (also the end-card tagline) |

### Waiting on the user
The user's ElevenLabs "Hassan" recording of this script. When it arrives:
1. Run the voice steps in section 5. Write `shorts/dpay/dm/make_voice_el.py` with CHUNKS following the actual read.
2. Add `shorts/dpay/dm/voice_el/*.mp3` to `.gitignore`.
3. Replace the **provisional** `T` beat table in `video/src/videos/dm/story.ts` with real frames from `subs.json`. Each T key maps to the first chunk of a beat or sentence: hook1, hook2, set1–3, act1–8, snap1–3, dead1–2, you1–3, dp1–3, cb1–2, tag. `END_AT = T.tag`; `TOTAL = T.tag + 120`.
4. Replace the provisional `video/src/videos/dm/subs.json`, which is fake evenly spaced timing for still checks only, with the real one.
5. Write `shorts/dpay/dm/audio/sound.py`, new SFX for this story:
   - message pings and bubble pops
   - a camera shutter for the photo flash
   - a whoosh down the bubble lane
   - a "Seen" sting
   - poofs for the vanishing buyers
   - clock ticks at 2 a.m.
   - typing clicks
   - a swipe whoosh
   - a DPay confirm chime
   - heart pops
   - and a fresh music feel, so it doesn't sound like videos 1–3

### Built so far (all new, nothing from the old city)
- **`places.ts`**: all coordinates. Kitchen at KX=200, house exterior at HX=400, inbox world at IX=−300. MEHAK_AT, CAKE_AT, CLOCK_AT, TAG_AT, GATES_Z=[46,60,74,88], and GATE_TEXT reversed because the buyer walks toward the lens.
- **`set.ts`**, three new sets:
  1. **Mehak's kitchen at night:**
     - room: terracotta/cream checker floor, white tiles with a teal star motif, mint cabinets with brass handles
     - appliances: gas hob with a red kettle, a glowing oven, a mixer, a fridge covered in order slips and an "ORDERS" board
     - shelves and wall: an open shelf with jars, pink "Mehak's Bakes" cake boxes, a wall clock at 2:00
     - island: a wooden island with a two-tier pink cake with strawberries on a stand, a mixing bowl and whisk, a flour bag, a piping bag, and a phone on a tripod
     - lighting: a ring light on a stand, a green pendant lamp, coloured fairy lights
     - left wall: a window onto a night view of the Margalla hills with pink curtains
     - right wall: a dark hallway door
  2. **Outside, Islamabad at night:**
     - house: a white two-storey house with warm-lit windows (the kitchen window is KWIN), a balcony, and a porch light
     - boundary wall with a black gate and pink bougainvillea
     - street: pines, lamp posts, asphalt with lane marks and a green verge
     - backdrop: the Margalla hills as dark green humps with a sprinkle of lights, a moon and stars
  3. **Inside the inbox:**
     - an endless violet floor with a rounded-square grid and a glowing lane
     - towers of giant extruded 3D chat bubbles ("Price?", "Price plz", "Kitne ka hai?", "PP", "Rs 4,500", "Seen" …); white bubbles are incoming, purple bubbles have a right tail
     - a giant hanging kraft price tag, "DM for price / Rs ???", that swings (`tagSwing` in story.ts, applied in world.ts)
     - a neon "Seen ✓✓" sign, four coloured gates, and stars
- **`lights.ts` / `grade.ts`**: new light names `kitchen` (warm interior), `out` (blue moonlight), `neon` (lavender/pink inbox), with sky colours and grades. The old day and golden presets remain but are unused.
- **`world.ts`**: builds `buildSets()`; the clouds, sun disc and parcels were removed.
- **`toon.ts`**: new outfits:
  - `MEHAK`: mustard kurta, pink dupatta
  - `ALI`: teal shirt, wavy hair
  - `BUYERS`: the folk outfits plus four new ones
- **`screens.ts`**: new fx cards fxHeart, fxTyping, fxSwipe, fxCake, fxSign.
  - **Still to do:** the new phone-insert screen states used by `PHONE` in story.ts:
    - `profile0`: Instagram profile "mehaks.bakes" with cakes
    - `post0` / `post1`: the cake post with the caption "DM for price", then comments flooding in with "Price?"
    - `how0`: a chat saying "Payment kaise karun?" with an account-number reply
    - `link0`: her post or story with a DPay "Order now · Rs 4,500" link
    - `pay0` / `pay1`: the DPay checkout, "Mehak's Bakes Rs 4,500", picking any bank app
    - `confirm0` / `confirm1`: "Order confirmed ✓"

    The `screen()` switch in screens.ts must get these keys; the old kurta, insta and chat screens can be adapted. Use the existing `dpayMark()` helper.
- **`story.ts`**: 11 shots:
  1. inbox hook: crane down past the bubble towers to the swinging tag
  2. the house exterior, pushing in to the lit kitchen window
  3. kitchen: wide → MS with the profile insert → cake close-up with the photo flash → post insert
  4. inbox lane race, with "price?" bubbles rushing at the lens
  5. kitchen: Mehak replying, bubbles popping, "Rs 4,500", then dazed
  6. inbox: the Seen sign, then the buyer crowd with "Payment kaise karun?" bubbles and the Account number / Transfer / Screenshot signs, then half the crowd vanishes in puffs
  7. kitchen: the 2 a.m. clock close-up → x200 "Price?" → CU with the cake card x12
  8. inbox crowd with "?" over everyone
  9. kitchen CU deadpan
  10. inbox: Ali walks toward the lens through the four gates; his mood drops at each gate; typing dots; then a thumb-swipe fx as he drifts out of the lane
  11. kitchen: DPay inserts → laugh with a thumbs-up burst → wide with hearts and "Cake zabardast tha!" bubbles

  The photo flash is at `FLASH_AT`.
- **`cast.ts`**: rewritten for these shots.
- **`Short.tsx`**: composition `DmShort` / `DM_FRAMES` with:
  - HL regex `DPay|DM for price|DM|Price?|Seen|Instagram|screenshot|confirm|200|baara`
  - end card tagline "DM nahin… DPay." on a lavender-tinted card
  - assets under `video/public/dm/`
  - an `audio.wav` that does not exist yet; render stills with `{"post":{"audio":false}}`
- `npx tsc --noEmit` passes.

### First test stills (frames 60, 180, 220, 300, 380), reviewed
- Frame 60 (inbox hook): bubble avenue, gates and Seen sign visible. Reads well. The bubble towers are a bit dense and samey (all lavender); white incoming bubbles could stand out more.
- Frame 180 (the tag close-up): "DM for price / Rs ???" reads great.
- Frame 220 (house exterior): the house reads, but it's flat and plain. Improve it: the camera angle could show more of the hills and moon, and add a lamp-light pool, bougainvillea and pines in frame.
- Frame 300 (kitchen wide): looks good and clearly a new world. Pendant lamp, fairy lights, cake, mint cabinets. The **walls and cabinets read very pink and washed out**; tune the kitchen light or grade so the mint cabinets read mint.
- Frame 380 (kitchen MS): good, with Mehak in focus.
- Nothing past frame 380 has been checked yet: shots 4–11, crowd, gates, Ali's walk, fx, inserts.

## 7. Practical notes

- Composition IDs in Root.tsx: ParcelShort, ScreenshotShort, PhoneShort, **DmShort**, plus Test and Sheet.
- `video/src/videos/dm/build.ts` still has old town helpers; only `Batch`, `boxGeo`, `quad`, `V` and `lam` are used. `story.ts` exports `D0 = 0` only because build.ts imports it.
- Video 4's camera helpers in story.ts:
  - `K_WIDE`, `K_MS`, `K_CU`, `K_CAKE`, `K_CLOCK` (kitchen)
  - `lane()` (inbox race)
  - `aliCam()` (tracks Ali)
  - `hold()` (slow push), `drift()` (sideways)
- Character cards always face the camera (billboards). For walking shots, have people walk **toward** the lens.
- Earlier bug lessons:
  - Keep fx and bubbles inside the frame and clear of the subtitle band (subtitles sit at y≈1290–1450 of 1920; phone UI below y≈1060 is hidden behind them).
  - Avoid emoji in canvas text.
  - Avoid coplanar faces, which flicker.

## 8. How to talk to this user

The user writes casually, often by voice dictation, in English with some Urdu. They expect Claude to:
- carry on autonomously,
- send the MP4 when done,
- keep replies short.

They answered "how long will it take" questions before; a full render takes about 2 hours.

## 9. Next steps (in order)

1. Ask the user for the ElevenLabs "Hassan" voiceover of the video 4 script, if they haven't uploaded it yet. The script is in `shorts/dpay/dm/SCRIPT_TO_RECORD.md`.
2. Meanwhile, finish the visuals:
   - build the new phone screens (section 6)
   - fix the pink cast in the kitchen
   - improve the exterior shot
   - check stills for shots 4–11 and fix the framing
3. When the voice arrives:
   1. Run Whisper, then make_voice_el.py, then subs.json.
   2. Retime `T`.
   3. Write sound.py and run it to produce audio.wav.
   4. Check stills, then do the full render to `video/out/dm_v1.mp4`.
   5. QA (loudness, frames), then send it to the user.
   6. Commit and push to `claude/cool-cannon-nok6f6`.
4. Keep the "every video looks different" rule for videos 5 and later: new sets, palettes, camera language and set pieces each time.
5. Re-offer the Drive upload option (section 4).
