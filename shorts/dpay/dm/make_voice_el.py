"""The recorded (ElevenLabs "Hassan") Urdu voiceover -> voice_el/voice.wav and subs.json.

Word timings come from Whisper (medium, word_timestamps) in voice_el/words_raw.json. Each subtitle chunk is a run of
Whisper words (the count after the Roman text), snapped to the pauses found by ffmpeg silencedetect. The film is timed
straight to this voice.

usage: python make_voice_el.py"""
import json, os, re, subprocess

HERE = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(HERE, "voice_el")
FPS, LEAD = 30, 0.25
CHUNKS = [
 ("hook", "Pakistan ka sab se mashhoor price tag… koi number nahin hai.", 11),
 ("hook", "Woh hai: \"DM for price.\"", 6),
 ("setting", "Yeh Mehak hai.", 3),
 ("setting", "Islamabad mein apne kitchen se cake banati hai.", 9),
 ("setting", "Us ka poora business ek Instagram page hai.", 8),
 ("action", "Woh ek cake ki tasveer lagati hai.", 7),
 ("action", "Neechay likhti hai: \"DM for price.\"", 7),
 ("action", "Aur phir… \"Price?\" \"Price plz.\" \"Kitne ka hai?\"", 8),
 ("action", "Mehak har aik ko jawab deti hai.", 7),
 ("action", "Rate batati hai… aur jawab aata hai: \"Seen.\"", 8),
 ("action", "Jo bachte hain, woh poochte hain: \"Payment kaise karun?\"", 9),
 ("action", "Account number, transfer, screenshot…", 5),
 ("action", "aur aadhe log wahin ghaib.", 5),
 ("snap", "Raat ke do baje woh hisaab lagati hai.", 8),
 ("snap", "Do sau baar \"price?\"…", 4),
 ("snap", "aur baara cake.", 4),
 ("deadpan", "Achhi khabar: sab ne poocha.", 5),
 ("deadpan", "Buri khabar… sab ne sirf poocha.", 6),
 ("yousee", "Dekho, khareedar usi lamhay tayyar hota hai jab woh price poochta hai.", 12),
 ("yousee", "Phir jawab ka intezaar, account number, transfer, screenshot…", 9),
 ("yousee", "har qadam par us ka angootha aage scroll kar jata hai.", 11),
 ("dpay", "Ab Mehak har cake ke saath ek DPay link lagati hai.", 11),
 ("dpay", "Qeemat saamne, kisi bhi app se seedha us ke account mein,", 11),
 ("dpay", "aur DPay second'on mein order confirm karta hai.", 8),
 ("callback", "Us ke DMs ab bhi bharay hue hain.", 8),
 ("callback", "Bas ab sab likhte hain: \"Cake zabardast tha!\"", 8),
 ("tag", "DM nahin… DPay.", 3),
]
words = json.load(open(os.path.join(D, "words_raw.json"), encoding="utf-8"))
log = subprocess.run(["ffmpeg", "-hide_banner", "-i", os.path.join(D, "voice.mp3"), "-af", "silencedetect=noise=-38dB:d=0.1",
                      "-f", "null", "-"], capture_output=True, text=True).stderr
sil = list(zip([float(x) for x in re.findall(r"silence_start: ([\d.]+)", log)], [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]))
def snap_end(t):
    for a, b in sil:
        if a - 0.12 <= t <= b + 0.05 and a <= t + 0.12: return min(t, a + 0.04)
    return t
def snap_start(t):
    for a, b in sil:
        if a - 0.05 <= t <= b + 0.05: return max(t, b - 0.04)
    return t
subs, wi = [], 0
for beat, ro, n in CHUNKS:
    ws = words[wi:wi + n]; wi += n
    s, e = snap_start(ws[0]["s"]) + LEAD, snap_end(ws[-1]["e"]) + LEAD
    print(f"{beat:9s} {s:6.2f}-{e:6.2f} f{round(s*FPS):5d}-{round(e*FPS):5d} {' '.join(w['w'].strip() for w in ws)}  | {ro}")
    subs.append({"beat": beat, "ro": ro, "s": round(s, 3), "e": round(e, 3), "w": [[w["w"].strip(), round(w["s"] + LEAD, 2)] for w in ws]})
assert wi == len(words), (wi, len(words))
dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", os.path.join(D, "voice.mp3")],
                           capture_output=True, text=True).stdout) + LEAD
json.dump({"duration": round(dur, 3), "subs": subs}, open(os.path.join(D, "subs.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", os.path.join(D, "voice.mp3"), "-af", f"adelay={int(LEAD * 1000)}",
                "-ar", "48000", "-ac", "1", os.path.join(D, "voice.wav")], check=True)
print("dur", round(dur, 2), "frames", round(dur * FPS))
