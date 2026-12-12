"""Urdu voice (edge-tts ur-PK-AsadNeural) + word timings + Roman Urdu subtitle chunks.
usage: python make_voice.py [rate]  -> voice/voice.wav, voice/words.json, voice/subs.json"""
import asyncio, json, os, re, subprocess, sys
import edge_tts
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "voice")
RATE = sys.argv[1] if len(sys.argv) > 1 else "+8%"
PROXY = os.environ.get("HTTPS_PROXY") or None
lines = []
for raw in open(os.path.join(HERE, "script.txt"), encoding="utf-8"):
    if not raw.strip() or raw.startswith("#"): continue
    beat, ur, ro = [s.strip() for s in raw.split("::")]
    urc = [c.strip() for c in ur.split("|")]; roc = [c.strip() for c in ro.split("|")]
    assert len(urc) == len(roc), beat
    lines.append((beat, urc, roc))
norm = lambda w: re.sub(r"[،۔…!؟?,.\"'«»:]", "", w)
async def main():
    text = "\n".join(" ".join(u) for _, u, _ in lines)
    c = edge_tts.Communicate(text, "ur-PK-AsadNeural", rate=RATE, boundary="WordBoundary", proxy=PROXY)
    words = []
    with open(os.path.join(OUT, "voice.mp3"), "wb") as f:
        async for ch in c.stream():
            if ch["type"] == "audio": f.write(ch["data"])
            elif ch["type"] == "WordBoundary":
                words.append({"w": ch["text"], "s": ch["offset"] / 1e7, "e": (ch["offset"] + ch["duration"]) / 1e7})
    return words
words = asyncio.run(main())
# align script tokens to boundary words in order
subs, wi, beats = [], 0, []
for beat, urc, roc in lines:
    b0 = None
    for u, r in zip(urc, roc):
        toks = [norm(t) for t in u.split() if norm(t)]
        s = None
        for t in toks:
            while wi < len(words) and norm(words[wi]["w"]) == "": wi += 1
            assert wi < len(words), f"ran out at {beat} {t}"
            if norm(words[wi]["w"]) != t: print("WARN mismatch", beat, repr(t), repr(words[wi]["w"]))
            words[wi]["beat"] = beat
            if s is None: s = words[wi]["s"]
            e = words[wi]["e"]; wi += 1
        subs.append({"beat": beat, "ro": r, "ur": u, "s": round(s, 3), "e": round(e, 3)})
        if b0 is None: b0 = s
    beats.append({"beat": beat, "s": round(b0, 3), "e": round(e, 3)})
print("unmatched trailing words:", len(words) - wi)
GAP, LEAD = 0.35, 0.15   # silence kept between beats / before the first word
cuts, shift = [], 0.0       # segments of source audio to keep: (src_start, src_end)
starts = [b["s"] for b in beats]; ends = [b["e"] for b in beats]
seg_s = max(0.0, starts[0] - LEAD)
shifts = []
for i in range(len(beats)):
    out_start = (sum(c[1]-c[0] for c in cuts)) + (starts[i] - seg_s)
    shifts.append(out_start - starts[i])
    seg_e = ends[i] + (GAP / 2 if i < len(beats) - 1 else 0.6)
    cuts.append((seg_s, seg_e))
    if i + 1 < len(beats): seg_s = max(seg_e, starts[i + 1] - GAP / 2)
def remap(t):
    for i in range(len(beats) - 1, -1, -1):
        if t >= cuts[i][0] - 1e-6: return round(t + shifts[i], 3)
    return round(t + shifts[0], 3)
for w in words: w["s"], w["e"] = remap(w["s"]), remap(w["e"])
for s in subs: s["s"], s["e"] = remap(s["s"]), remap(s["e"])
for b in beats: b["s"], b["e"] = remap(b["s"]), remap(b["e"])
fl = "".join(f"[0:a]atrim={a:.4f}:{b:.4f},asetpts=PTS-STARTPTS[a{i}];" for i, (a, b) in enumerate(cuts))
fl += "".join(f"[a{i}]" for i in range(len(cuts))) + f"concat=n={len(cuts)}:v=0:a=1[out]"
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", os.path.join(OUT, "voice.mp3"), "-filter_complex", fl, "-map", "[out]", "-ar", "48000", "-ac", "1", os.path.join(OUT, "voice.wav")], check=True)
dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", os.path.join(OUT, "voice.wav")], capture_output=True, text=True).stdout)
json.dump(words, open(os.path.join(OUT, "words.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
json.dump({"duration": dur, "beats": beats, "subs": subs}, open(os.path.join(OUT, "subs.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"duration {dur:.2f}s, {len(words)} words, {len(words)/dur:.2f} w/s")
for b in beats: print(f"{b['beat']:9s} {b['s']:6.2f} - {b['e']:6.2f}")
