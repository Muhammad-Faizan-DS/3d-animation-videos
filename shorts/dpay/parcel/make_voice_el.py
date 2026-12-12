"""The recorded (ElevenLabs "Hassan") Urdu voiceover -> voice_el/voice.wav, subs.json and timemap.json.

Word timings come from Whisper (medium, word_timestamps) in voice_el/words.json. Each script chunk is a run of
Whisper words (counts below, Whisper splits a few words differently from the script), snapped to the real pauses
found by ffmpeg silencedetect. timemap.json maps the animation's story frames (timed to the first TTS voice,
voice/subs.json) to frames of the new voice, chunk by chunk, so the film follows the new delivery.

usage: python make_voice_el.py   (after whisper wrote voice_el/words.json)"""
import json, os, re, subprocess

HERE = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(HERE, "voice_el")
FPS, LEAD = 30, 0.25          # silence put in front of the first word
COUNTS = {"hook": [6, 8, 6], "setting": [3, 9, 6], "pack": [2, 2, 3, 6], "knock": [6, 7], "back": [4, 6, 7],
          "again": [4, 3, 3, 6], "snap": [4, 10, 6], "deadpan": [2, 6, 2, 4], "yousee": [1, 8, 6], "fifth": [3, 7],
          "advance": [9, 4, 4], "dpay": [5, 5, 4, 6, 7], "callback": [6, 2, 2], "tag": [4]}
RO_FIX = {}  # Roman text tweaks where the read differs from the script

lines = []
for raw in open(os.path.join(HERE, "script.txt"), encoding="utf-8"):
    if not raw.strip() or raw.startswith("#"): continue
    beat, ur, ro = [s.strip() for s in raw.split("::")]
    lines.append((beat, [c.strip() for c in ur.split("|")], [c.strip() for c in ro.split("|")]))
lines.append(("tag", ["پہلے ایڈوانس، پھر پارسل۔"], ["Pehle advance, phir parcel."]))

words = json.load(open(os.path.join(D, "words.json"), encoding="utf-8"))
assert sum(sum(v) for v in COUNTS.values()) == len(words), (sum(sum(v) for v in COUNTS.values()), len(words))

# pauses in the recording
log = subprocess.run(["ffmpeg", "-hide_banner", "-i", os.path.join(D, "voice.mp3"), "-af", "silencedetect=noise=-38dB:d=0.1",
                      "-f", "null", "-"], capture_output=True, text=True).stderr
ss = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", log)]
se = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]
sil = list(zip(ss, se))

def snap_end(t):    # a word end that runs into a pause ends where the pause starts
    for a, b in sil:
        if a - 0.12 <= t <= b + 0.05 and a <= t + 0.12: return min(t, a + 0.04)
    return t
def snap_start(t):  # a word start inside a pause starts where the pause ends
    for a, b in sil:
        if a - 0.05 <= t <= b + 0.05: return max(t, b - 0.04)
    return t

old = json.load(open(os.path.join(HERE, "voice", "subs.json"), encoding="utf-8"))["subs"]
subs, wi, oi, anchors = [], 0, 0, [(0.0, 0.0)]
for beat, urc, roc in lines:
    assert len(COUNTS[beat]) == len(urc), beat
    for n, u, r in zip(COUNTS[beat], urc, roc):
        ws = words[wi:wi + n]; wi += n
        s, e = snap_start(ws[0]["s"]) + LEAD, snap_end(ws[-1]["e"]) + LEAD
        print(f"{beat:9s} {s:6.2f}-{e:6.2f}  {ws[0]['w'].strip()} … {ws[-1]['w'].strip()}  | {r}")
        if beat == "tag": tag = (s, e); continue
        subs.append({"beat": beat, "ro": RO_FIX.get(r, r), "ur": u, "s": round(s, 3), "e": round(e, 3)})
        o = old[oi]; oi += 1
        assert o["ro"] == r, (o["ro"], r)
        anchors.append((o["s"] * FPS, s * FPS))  # chunk starts only: pauses stretch with their line, never to zero

# end card: old story put it at 1990 (28 f after the last word); the new read says the tagline itself, so the card
# fades up a beat into "Pehle advance" and holds 2 s after "phir parcel"
OLD_END, OLD_TOTAL = 1990, 2070
END = round((tag[0] + 0.3) * FPS); TOTAL = round(tag[1] * FPS) + 60
anchors = [a for a in anchors if a[0] < OLD_END - 1 and a[1] < END - 1] + [(OLD_END, END), (OLD_TOTAL, TOTAL)]
for (a0, b0), (a1, b1) in zip(anchors, anchors[1:]): assert a1 > a0 and b1 >= b0, (a0, b0, a1, b1)

beats = []
for s in subs:
    if beats and beats[-1]["beat"] == s["beat"]: beats[-1]["e"] = s["e"]
    else: beats.append({"beat": s["beat"], "s": s["s"], "e": s["e"]})
dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", os.path.join(D, "voice.mp3")],
                           capture_output=True, text=True).stdout) + LEAD
json.dump({"duration": round(dur, 3), "beats": beats, "subs": subs, "tag": [round(tag[0], 3), round(tag[1], 3)]},
          open(os.path.join(D, "subs.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
json.dump({"fps": FPS, "end": END, "total": TOTAL, "anchors": [[round(a, 2), round(b, 2)] for a, b in anchors]},
          open(os.path.join(D, "timemap.json"), "w"), indent=0)
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", os.path.join(D, "voice.mp3"), "-af", f"adelay={int(LEAD * 1000)}",
                "-ar", "48000", "-ac", "1", os.path.join(D, "voice.wav")], check=True)
print("end", END, "total", TOTAL, "anchors", len(anchors), "dur", round(dur, 2))
