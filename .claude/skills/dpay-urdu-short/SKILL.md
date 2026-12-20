---
name: dpay-urdu-short
description: Make a ~55-75 s vertical (1080x1920) cartoon short for DPay (dpay.com.pk) with an Urdu voiceover the user records on ElevenLabs, Roman Urdu subtitles, character dialogue, stickers and meme text, fast cuts, and a brand-new world every video (2D ink cartoon characters in a 3D three.js world, rendered with Remotion). Use for DPay campaign planning, funnel allocation, posting calendars, any new DPay video, "next video", "start video N", a DPay script in Urdu, or when the user sends a voiceover MP3 for a DPay script.
---

# DPay Urdu shorts

A fork of the MIT **cartoon-3d-short** skill (credit: `LICENSE-original-cartoon-3d-short`), reshaped for this
project's workflow:

1. **Problem-first, product-last.** A Pakistani trend or pain the viewer recognises ("ye to hum hain"); DPay arrives only in the last ~10 s.
2. **Urdu.** Scripts in Urdu script + Roman Urdu. Subtitles are Roman Urdu. Voices are recorded by the USER on ElevenLabs (narrator "Hassan – Friendly Urdu Male"; other voices for characters). Never synthesize the voice (the user rejected TTS as fake).
3. **Engaging.** A hook in the first 2 s, a visual change every 2–4 s, stickers and meme text, characters who talk (lip-sync + name tags), phone inserts, a punchline end card. See `references/ENGAGEMENT.md`.
4. **Every video different.** Keep DPay highlights and accents consistent. A new world, environment palette, camera language, music palette and look each time; retain the engine, brand identity and recurring face. See `references/VARIETY.md` and `references/LEDGER.md`.

## Read first, every time
| File | When |
|---|---|
| `references/BRAND.md` | before writing any line about the product |
| `references/SCRIPT_URDU.md` | writing the script |
| `references/VARIETY.md` + `references/LEDGER.md` | before designing the world (pick unused axes) |
| `references/ENGAGEMENT.md` | planning shots, stickers, inserts |
| `references/CAST.md` | characters (Hamza recurs; everyone else is new) |
| `references/VOICE.md` | when the MP3s arrive |
| `references/ENGINE.md` | building the module (files, what to edit, what not to) |
| `references/QA.md` | before sending anything |

## The workflow
0. **Ask first.** Follow [campaign planning](references/CAMPAIGN.md) for every new batch or unplanned short. Gather the brief, then share the funnel split and posting calendar before scripting. Resume a planned video from its row.
1. **Pick the idea for the planned audience and stage** (backlog in `shorts/dpay/SCRIPTS.md`, or a current Pakistani trend). Check LEDGER.md: the trend must be new.
2. **Write the script** (`SCRIPT_URDU.md`): ~170–230 words, 55–75 s, beats `hook → setting → action → snap → deadpan → yousee → dpay → callback → tag`, with 2–6 dialogue lines for characters. Fill the LEDGER row (world, palette, camera, music, look) at the same time and check it against the last 3 rows.
3. **Scaffold:** `bash .claude/skills/dpay-urdu-short/templates/tools/new_video.sh <id> <CompName>`. This creates the module, registers it in Root.tsx, sets up `shorts/dpay/<id>/` (script.txt, make_voice.py, audio/sound.py) and the gitignore line for the voice MP3s.
4. **Send the user the recording sheet:** write `shorts/dpay/<id>/SCRIPT_TO_RECORD.md` (VOICE.md shows the format): one block per speaker, Urdu script, in order, with delivery notes. Send it with SendUserFile. The user records the narrator in Hassan; each character as a separate MP3.
5. **While waiting, build the world from scratch:** `places.ts`, `set.ts` (the new sets; use `kit.ts` / `paint.ts` primitives only), new outfits in `toon.ts` for the new people, lights/grade presets for the new moods, `screens.ts` SHOP + VIDEO_SCREENS, `speakers.ts`, `FILM` in story.ts. Check stills with the starter subs.json (fake timing is fine for framing).
6. **When the MP3s arrive:** save them as `shorts/dpay/<id>/voice/<who>.mp3` (narrator.mp3, hero.mp3, …). Then run `python3 make_voice.py` in `shorts/dpay/<id>/`. It runs Whisper, cuts and orders the lines, writes voice.wav + subs.json + beats.ts and copies them into the module. Read its printout; pin any wrong split with COUNTS.
7. **Time the film to the voice:** story.ts T comes from BEATS automatically. Write SHOTS, CAMS (cut on beats and on word hits), STICKERS, PHONE, KICKS, DOF and cast.ts `stage()` against T. Stills check: `templates/tools/stills.sh <Comp> <abs.png> frames…`, at least one frame per shot.
8. **Sound:** edit `shorts/dpay/<id>/audio/sound.py` (audition three original episode themes per VARIETY.md and record the winner, SECTIONS on T, BEDS for the new sets, a CUE on every cut / sticker slam / phone change), then run it: `python3 sound.py ../voice/voice.wav ../../../../video/public/<id>/audio.wav`.
9. **Render** in the background (`templates/tools/render.sh <Comp> video/out/<id>_v1.mp4`, ~1.5–2 h for 70 s), then QA (`templates/tools/qa.py`) and look at the sheets (QA.md).
10. **Send** the MP4 (SendUserFile, status proactive). Update LEDGER.md and commit and push (never the MP3s).

## Hard rules
- The repo is public: never commit the user's voice MP3s (new_video.sh adds the gitignore line) or `.claude/skills/cartoon-3d-short/references/frames|sheets`.
- No model IDs in commits or code. Push only to the session's working branch; no PR unless asked.
- No coplanar faces (flicker); vehicles sit level; subtitles are never covered (band y 1240–1480).
- A video never imports from another video's folder. Copy nothing from `video/src/videos/<other>/set.ts`.
