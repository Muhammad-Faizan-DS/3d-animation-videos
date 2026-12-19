"""Build the film's voice track + subtitles from the user's ElevenLabs recordings (one MP3 per speaker).

usage: python3 make_voice.py            (run from shorts/dpay/<id>/; reads script.txt and voice/<who>.mp3)

How it works
 1. script.txt lines:  beat | who | Urdu | Roman [| +pause]. Each line is one subtitle chunk.
 2. Every speaker file voice/<who>.mp3 holds that speaker's lines IN SCRIPT ORDER (pauses between lines are fine).
    Or: ONE file voice/all.mp3 with every line of every voice in script order (kept as one continuous take; the
    `who` column still drives name tags and lip-sync).
    Whisper (medium, Urdu, word timestamps) gives its words -> voice/<who>.words.json (cached; delete to redo).
 3. Each speaker's words are shared out to its lines by Roman word count, then each boundary snaps to the biggest
    pause between words within +-3 words of the proportional point (people pause between chunks). If a split is
    wrong, pin it: put the Whisper word count for a line in COUNTS below ({line_number: n}).
 4. Lines of one speaker that follow each other in the script form a "run" and are copied as ONE continuous piece of
    audio (the natural read stays untouched). Between runs (a speaker change) we insert GAP seconds (+ the line's
    optional +pause), so dialogue sits back to back like a conversation.
 5. Output: voice/voice.wav (48 kHz mono, LEAD seconds of silence first) and voice/subs.json
    {"duration", "subs": [{beat, who, ro, s, e, w: [[word, start_s], ...]}]}. Also writes beats.ts (BEATS = first frame per beat, VOICE_END_AT, VOICE_TOTAL) and copies subs.json + beats.ts into
    video/src/videos/<id>/ when that folder exists. story.ts builds T from BEATS."""
import json
import os
import subprocess
import sys

import numpy as np
from scipy.io import wavfile

HERE = os.getcwd(); VD = os.path.join(HERE, "voice")
LEAD, GAP, SR = 0.25, 0.30, 48000
COUNTS: dict[int, int] = {}          # optional manual pins: {script line index (0-based, chunks only): whisper word count}
WH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "whisper_words.py")
if not os.path.exists(WH):  # copied next to the script by new_video.sh? fall back to the skill copy
    WH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../.claude/skills/dpay-urdu-short/templates/voice/whisper_words.py")

lines = []
for raw in open(os.path.join(HERE, "script.txt"), encoding="utf-8"):
    raw = raw.strip()
    if not raw or raw.startswith("#"): continue
    p = [x.strip() for x in raw.split("|")]
    pause = float(p[4].lstrip("+")) if len(p) > 4 and p[4] else 0.0
    lines.append({"beat": p[0], "who": p[1], "ur": p[2], "ro": p[3], "pause": pause})
# one file per speaker (voice/<who>.mp3), or ONE file with every voice in script order (voice/all.mp3)
SINGLE = os.path.exists(os.path.join(VD, "all.mp3"))
for l in lines: l["file"] = "all" if SINGLE else l["who"]
speakers = sorted({l["file"] for l in lines})

def load_audio(path):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()

words, audio = {}, {}
for sp in speakers:
    mp3 = os.path.join(VD, f"{sp}.mp3")
    if not os.path.exists(mp3): sys.exit(f"missing recording: {mp3}")
    wj = os.path.join(VD, f"{sp}.words.json")
    if not os.path.exists(wj): subprocess.run([sys.executable, WH, mp3, wj], check=True)
    words[sp] = json.load(open(wj, encoding="utf-8")); audio[sp] = load_audio(mp3)

# ---- share each speaker's words out to its lines ----
for sp in speakers:
    idx = [i for i, l in enumerate(lines) if l["file"] == sp]; ws = words[sp]; n = len(ws)
    rc = np.array([len(lines[i]["ro"].split()) for i in idx], float)
    bounds = [0]
    for k in range(1, len(idx)):
        if idx[k - 1] in COUNTS: bounds.append(bounds[-1] + COUNTS[idx[k - 1]]); continue
        target = int(round(n * rc[:k].sum() / rc.sum()))
        lo, hi = max(bounds[-1] + 1, target - 3), min(n - (len(idx) - k), target + 3)
        best = max(range(lo, hi + 1), key=lambda j: (ws[j]["s"] - ws[j - 1]["e"]) - 0.02 * abs(j - target)) if hi >= lo else max(bounds[-1] + 1, min(target, n - 1))
        bounds.append(best)
    bounds.append(n)
    for k, i in enumerate(idx):
        seg = ws[bounds[k]:bounds[k + 1]]
        if not seg: sys.exit(f"line {i} ({sp}) got no words: pin COUNTS")
        lines[i]["src"] = (seg[0]["s"], seg[-1]["e"]); lines[i]["words"] = seg

# ---- runs -> timeline ----
out, t, subs = [np.zeros(int(LEAD * SR), np.float32)], LEAD, []
i = 0
while i < len(lines):
    j = i
    while j + 1 < len(lines) and lines[j + 1]["file"] == lines[i]["file"] and (SINGLE or lines[j + 1]["who"] == lines[i]["who"]) and lines[j + 1]["pause"] == 0: j += 1
    sp = lines[i]["file"]
    if i > 0:
        g = (0.0 if SINGLE else GAP) + lines[i]["pause"]; out.append(np.zeros(int(g * SR), np.float32)); t += g
    a0 = max(0.0, lines[i]["src"][0] - 0.06); a1 = lines[j]["src"][1] + 0.12
    clip = audio[sp][int(a0 * SR):int(a1 * SR)]
    for k in range(i, j + 1):
        L = lines[k]; s = t + (L["src"][0] - a0); e = t + (L["src"][1] - a0)
        subs.append({"beat": L["beat"], "who": L["who"], "ro": L["ro"], "s": round(s, 3), "e": round(e, 3),
                     "w": [[w["w"].strip(), round(t + w["s"] - a0, 3)] for w in L["words"]]})
    out.append(clip); t += len(clip) / SR
    i = j + 1
out.append(np.zeros(int(0.5 * SR), np.float32))
y = np.concatenate(out); y = y / max(1e-6, float(np.abs(y).max())) * 0.89
wavfile.write(os.path.join(VD, "voice.wav"), SR, (y * 32767).astype(np.int16))
json.dump({"duration": round(len(y) / SR, 3), "subs": subs}, open(os.path.join(VD, "subs.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
# beats.ts: first frame of every beat, the end card after the last word, TOTAL = END_AT + 120 (4 s card).
beats = {}
for c in subs: beats.setdefault(c["beat"], round(30 * c["s"]))
last = subs[-1]
end_at = round(30 * last["s"])  # the tag line (last chunk) is read over the end card
ts = ("// GENERATED by make_voice.py from voice/subs.json: do not edit by hand (re-run make_voice.py).\n"
      f"export const BEATS = {json.dumps(beats)} as const;\n"
      f"export const VOICE_END_AT = {end_at};\nexport const VOICE_TOTAL = {max(end_at + 120, round(30 * len(y) / SR) + 30)};\n")
mod = os.path.join(HERE, "..", "..", "..", "video", "src", "videos", os.path.basename(HERE))
for d in [VD] + ([mod] if os.path.isdir(mod) else []):
    open(os.path.join(d, "beats.ts"), "w").write(ts)
    if d != VD:
        json.dump({"duration": round(len(y) / SR, 3), "subs": subs}, open(os.path.join(d, "subs.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print("copied subs.json + beats.ts ->", os.path.relpath(d, HERE))
for s in subs: print(f'{round(30 * s["s"]):5d}  {s["s"]:6.2f}-{s["e"]:6.2f}  {s["who"]:<9} {s["ro"]}')
print(f"voice.wav {len(y) / SR:.2f} s, {len(subs)} chunks")
