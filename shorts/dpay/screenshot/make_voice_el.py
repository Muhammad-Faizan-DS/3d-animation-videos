"""The recorded (ElevenLabs "Hassan") Urdu voiceover -> voice_el/voice.wav and subs.json.

Word timings come from Whisper (medium, word_timestamps) in voice_el/words_raw.json. Each subtitle chunk is a run of
Whisper words (the count after the Roman text), snapped to the pauses found by ffmpeg silencedetect. The read differs
a little from script.txt, so the Roman lines below follow the recording. The film is timed straight to this voice.

usage: python make_voice_el.py"""
import json, os, re, subprocess

HERE = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(HERE, "voice_el")
FPS, LEAD = 30, 0.25
CHUNKS = [
 ("hook", "Har roz Pakistan ke sellers ko aise paison ki tasveerein milti hain…", 12),
 ("hook", "jo koi kharch hi nahin kar sakta.", 7),
 ("setting", "Yeh Hira hai.", 3),
 ("setting", "Anarkali, Lahore mein apni chhoti si workshop mein", 9),
 ("setting", "chamre ke boot banati hai.", 5),
 ("setting", "Us ki poori dukaan…", 4),
 ("setting", "bas ek Instagram page aur WhatsApp hai,", 8),
 ("setting", "jo kabhi rukta hi nahin.", 5),
 ("chat", "\"Price?\"", 1),
 ("chat", "\"DM.\"", 2),
 ("chat", "\"Account number bhejein.\"", 3),
 ("chat", "Das minute baad… ek screenshot aata hai.", 7),
 ("chat", "\"Transfer successful.\"", 2),
 ("pile", "Hira boot pack karti hai.", 5),
 ("pile", "Agli chat, ek aur screenshot.", 5),
 ("pile", "Phir ek aur.", 3),
 ("pile", "Jumme tak gallery mein chaalees screenshots…", 6),
 ("pile", "aur woh chaalees baar bank app check kar chuki hai.", 10),
 ("snap", "Hafte ki shaam woh hisaab lagati hai.", 7),
 ("snap", "Saintees payments bank mein hain.", 6),
 ("snap", "Baaqi teen…", 2),
 ("snap", "sirf us ki gallery mein.", 5),
 ("deadpan", "Achhi khabar:", 2),
 ("deadpan", "screenshot bilkul asli lag rahe thay.", 6),
 ("deadpan", "Buri khabar…", 2),
 ("deadpan", "screenshot bilkul asli lag rahe thay.", 6),
 ("yousee", "Dekho,", 1),
 ("yousee", "screenshot paisa nahin hota,", 4),
 ("yousee", "sirf paise ki tasveer hota hai.", 6),
 ("yousee", "Asal saboot sirf ek hai:", 5),
 ("yousee", "aap ke account mein aaya hua credit.", 7),
 ("hand", "Par har order alag bank apps mein check karna,", 9),
 ("hand", "aur saath boot bhi banana?", 5),
 ("hand", "Yeh kisi ke bas ki baat nahin.", 7),
 ("dpay", "Ab Hira bas ek DPay link bhejti hai.", 8),
 ("dpay", "Customer kisi bhi app se", 5),
 ("dpay", "seedha Hira ke account mein paise bhejta hai,", 8),
 ("dpay", "aur DPay khud confirm kar deta hai", 7),
 ("dpay", "ke paise waqai aa gaye.", 4),
 ("dpay", "Koi screenshot nahin chahiye.", 4),
 ("callback", "Hira ki gallery ab bhi screenshots se bhari hai.", 9),
 ("callback", "Bas farq itna hai ke ab…", 6),
 ("callback", "un mein customers us ke boot pehne khare hain.", 9),
 ("tag", "Screenshot nahin… confirmation.", 3),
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
