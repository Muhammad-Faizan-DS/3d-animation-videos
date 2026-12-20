# QA before sending

## Stills (before the full render)
`bash .claude/skills/dpay-urdu-short/templates/tools/stills.sh <Comp> /abs/sheet.png f1 f2 …` (half size, no audio).
Check at least: the hook frame (≤ 2 s), one frame per shot, every sticker, every phone state, the end card. Look for:
- faces and stickers clear of the subtitle band (y 1240–1480); stickers inside x 120–960;
- the hook readable with the sound off;
- the world reads as a NEW place next to the previous video (VARIETY.md);
- no tilted vehicles, nothing cut off at the frame edge by accident, no floating feet.

## After the full render
`python3 .claude/skills/dpay-urdu-short/templates/tools/qa.py video/out/<id>_v1.mp4 /abs/qa_dir [4]` reports:
- format (1080×1920, 30 fps, AAC 48 kHz), duration;
- loudness: integrated −14 ±1 LUFS, true peak ≤ −1 dBTP;
- pacing: visual changes (scene-cut detector) with every gap > 4 s listed; at most one (the deadpan);
- black frames;
- contact sheets every 3 s in the qa_dir. Look at every sheet.
`PASS_basic` true means format, loudness and black frames are fine; pacing and the sheets are your call.

## Watch for flicker
Scrub the frames around every cut and every door, wall and floor edge (the user caught a flickering door twice).
Any shimmer → coplanar faces or shadow radius, fix it before sending.

## Privacy and repo
- Voice MP3s are gitignored (`shorts/dpay/<id>/voice/*.mp3`); WAV and MP4 are gitignored globally. Check `git status` before committing.
- No personal details in any file or commit.

## Sending
SendUserFile the MP4 with status proactive and a one-line caption (title, length). Google Drive uploads fail over ~7 MB through the connector; offer a smaller copy or let the user upload it.

## Future DPay episodes
- Check the audience, hook, payoff, caption action and KPI against the agreed calendar row.
- Check actual highlights in FILM.highlight, sticker overrides, UI and end card on light and dark phone frames. Keep DPay oranges and readable type per BRAND.
- Compare the hook and groove against prior films, first solo and then under dialogue on phone speakers. Replace a recognisable repeat and log the chosen theme per VARIETY.
