# Voice: the user records, Claude cuts

## Who records what
- **Narrator:** ElevenLabs voice "Hassan – Friendly Urdu Male", read by the user. One MP3 with all narrator lines in order.
- **Each character with dialogue:** its own MP3, another ElevenLabs voice (the user chooses; female voices for female characters). All that speaker's lines in script order, in one file.
- Never use synthetic TTS made by Claude: the user rejected it as "fake and AI".

## The recording sheet (send it with the script)
Write `shorts/dpay/<id>/SCRIPT_TO_RECORD.md` and send it with SendUserFile:
```
# Video N: "<title>": script to record
Record one MP3 per voice. Read the lines in order, with a short pause between lines.

## narrator.mp3  (Hassan – Friendly Urdu Male)
1. پاکستان کا سب سے مشہور پرائس ٹیگ…   *Pakistan ka sab se mashhoor price tag…*
2. ...

## hero.mp3  (Mehak; suggested voice: a warm young female voice)
1. پرائس؟ ڈی ایم کریں!   *Price? DM karein!*  (tired, sarcastic)

## hamza.mp3  (Hamza; the same voice as last time)
1. ...
```
Add short delivery notes in brackets (excited / deadpan / whisper). Ask the user to name the files as above when they upload.

## Building the track
1. Save the uploads as `shorts/dpay/<id>/voice/<who>.mp3` (gitignored by new_video.sh).
2. `cd shorts/dpay/<id> && python3 make_voice.py`
   - Whisper medium (Urdu, word timestamps) per file → `voice/<who>.words.json` (cached).
   - Words are shared out to that speaker's lines by Roman word count, snapping to the biggest pause nearby.
   - Lines are laid out in script order: same-speaker runs stay continuous (the natural read is untouched); a 0.30 s gap (+ any `+pause`) at each speaker change.
   - Writes `voice/voice.wav`, `voice/subs.json`, `voice/beats.ts`, and copies subs.json + beats.ts into `video/src/videos/<id>/`.
3. Read the printout (frame, time, who, line). If a subtitle starts a word early or late, pin it: `COUNTS = {line_index: n_whisper_words}` in make_voice.py, then re-run.
4. If the user re-records, replace the MP3, delete `voice/<who>.words.json`, re-run. T moves with the voice.

## One file with every voice
If the user sends ONE MP3 holding every line of every voice in script order, save it as `voice/all.mp3` (no per-speaker
files). make_voice.py then keeps it as one continuous take, but still tags each line with its `who`, so name tags and
lip-sync work.
