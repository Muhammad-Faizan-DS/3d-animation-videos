"""The recorded (ElevenLabs "Hassan") Urdu voiceover -> voice_el/voice.wav and subs.json.

Word timings come from Whisper (medium, word_timestamps) in voice_el/words_raw.json. Each subtitle chunk is a run of
Whisper words (the count after the Roman text), snapped to the pauses found by ffmpeg silencedetect. The read differs
a little from script.txt, so the Roman lines below follow the recording. The film is timed straight to this voice.

usage: python make_voice_el.py"""
import json, os, re, subprocess

HERE = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(HERE, "voice_el")
FPS, LEAD = 30, 0.25
CHUNKS = [
 ("hook", "Pakistan mein 10 mein se 9 payments ab phone se hoti hain…", 12),
 ("hook", "siwaye ek jagah ke:", 4),
 ("hook", "online shopping.", 2),
 ("setting", "Khud dekh lo.", 3),
 ("setting", "Chai ke dhabay par QR code laga hai.", 8),
 ("setting", "Nani Eidi mobile wallet se bhejti hai.", 8),
 ("setting", "Rickshaw wala bhi kehta hai,", 5),
 ("setting", "\"Bhai, Raast kar dein.\"", 4),
 ("setting", "Poora mulk second'on mein paise bhej raha hai.", 8),
 ("action", "Magar jaise hi Instagram se kurta order karna ho…", 9),
 ("action", "\"Cash on delivery, please.\"", 4),
 ("action", "Seller majbooran maan jata hai.", 5),
 ("action", "Rider parcel aur khulay paison ka thaila utha kar", 9),
 ("action", "poora shehar ghoomta hai.", 4),
 ("action", "Aap ghar par nahin?", 4),
 ("action", "Parcel wapas.", 2),
 ("action", "Aur dono chakkaron ka kharcha seller ki jeb se.", 9),
 ("snap", "10 mein se 9 payments digital…", 6),
 ("snap", "magar online dukaan ab bhi cash ke lifafay par chal rahi hai.", 12),
 ("deadpan", "Achhi khabar:", 2),
 ("deadpan", "sab ke paas banking app hai.", 6),
 ("deadpan", "Buri khabar…", 2),
 ("deadpan", "kisi ko doosre ki app par bharosa nahin.", 8),
 ("yousee", "Dekho,", 1),
 ("yousee", "masla paisa kabhi tha hi nahin.", 6),
 ("yousee", "Masla sirf bharosa hai.", 4),
 ("yousee", "Khareedar ajnabi ko paise nahin bhejta.", 6),
 ("yousee", "Aur seller ko paise aate nazar nahin aate,", 9),
 ("yousee", "to woh screenshot maangta hai…", 5),
 ("yousee", "Arey bhai, screenshot to koi bhi edit kar le!", 9),
 ("dpay", "Bas yehi faasla DPay khatam karta hai.", 8),
 ("dpay", "Aap apne phone ki app se", 6),
 ("dpay", "seedha dukaan ko paise bhejein,", 5),
 ("dpay", "aur DPay second'on mein confirm kar dega", 9),
 ("dpay", "ke paise waqai pohanch gaye.", 5),
 ("callback", "Rider ab bhi aaye ga.", 5),
 ("callback", "Bas is baar…", 3),
 ("callback", "khulay paison ka thaila ghar chhor kar.", 7),
 ("tag", "Phone se payment… ab online bhi.", 7),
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
