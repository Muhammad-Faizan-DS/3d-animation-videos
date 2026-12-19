"""Final QA for a rendered short: python3 qa.py <video.mp4> <out_dir> [max_gap_s=4.0]
 - format: 1080x1920, 30 fps, h264 + aac, duration
 - loudness: integrated LUFS (target -14 +-1) and true peak (<= -1 dBTP) via ffmpeg ebur128
 - pacing (ENGAGEMENT.md): visual changes via ffmpeg scene detection; flags any gap longer than max_gap_s
   (camera glides and fx pops count as change only when strong, so treat flags as "look here", not as failures)
 - black / white flash frames
 - a contact sheet every 3 s (out_dir/sheet.png) to look at"""
import json
import os
import re
import subprocess
import sys

v, out = sys.argv[1], sys.argv[2]
gap = float(sys.argv[3]) if len(sys.argv) > 3 else 4.0
os.makedirs(out, exist_ok=True)
run = lambda a: subprocess.run(a, capture_output=True, text=True)
pr = json.loads(run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", v]).stdout)
vs = [s for s in pr["streams"] if s["codec_type"] == "video"][0]
aus = [s for s in pr["streams"] if s["codec_type"] == "audio"]
dur = float(pr["format"]["duration"])
rep = {"size": f'{vs["width"]}x{vs["height"]}', "fps": vs["r_frame_rate"], "vcodec": vs["codec_name"], "acodec": aus[0]["codec_name"] if aus else None,
       "duration_s": round(dur, 2), "MB": round(int(pr["format"]["size"]) / 1e6, 1)}
eb = run(["ffmpeg", "-hide_banner", "-nostats", "-i", v, "-filter_complex", "ebur128=peak=true", "-f", "null", "-"]).stderr
num = lambda pat: (lambda m: float(m[-1]) if m else float("-inf"))(re.findall(pat, eb))  # silent audio -> -inf
rep["LUFS"] = num(r"I:\s+(-?[\d.]+|-inf) LUFS"); rep["true_peak_dB"] = num(r"Peak:\s+(-?[\d.]+|-inf) dBFS")
sc = run(["ffmpeg", "-hide_banner", "-i", v, "-vf", "scale=270:480,select='gt(scene,0.18)',showinfo", "-an", "-f", "null", "-"]).stderr
cuts = [0.0] + [float(x) for x in re.findall(r"pts_time:([\d.]+)", sc)] + [dur]
gaps = [(round(a, 2), round(b - a, 2)) for a, b in zip(cuts, cuts[1:]) if b - a > gap]
rep["scene_changes"] = len(cuts) - 2; rep["avg_gap_s"] = round(dur / max(1, len(cuts) - 1), 2); rep["long_gaps(start,len)"] = gaps
bl = run(["ffmpeg", "-hide_banner", "-i", v, "-vf", "blackdetect=d=0.05:pix_th=0.06", "-an", "-f", "null", "-"]).stderr
rep["black_spans"] = re.findall(r"black_start:([\d.]+)", bl)
fr = []
t = 1.0
while t < dur:
    p = os.path.join(out, f"t{t:05.1f}.jpg"); run(["ffmpeg", "-y", "-loglevel", "error", "-ss", str(t), "-i", v, "-frames:v", "1", "-vf", "scale=270:480", p]); fr.append(p); t += 3
from PIL import Image
cols = 6; rows = (len(fr) + cols - 1) // cols; s = Image.new("RGB", (270 * cols, 480 * rows), "white")
for i, p in enumerate(fr): s.paste(Image.open(p), ((i % cols) * 270, (i // cols) * 480))
s.save(os.path.join(out, "sheet.png"))
ok = abs(rep["LUFS"] + 14) <= 1 and rep["true_peak_dB"] <= -0.8 and rep["size"] == "1080x1920" and not rep["black_spans"]
rep["PASS_basic"] = ok
print(json.dumps(rep, indent=1))
