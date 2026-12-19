"""Contact sheet: sheet.py out.png a.png b.png ... (270x480 tiles, 5 per row, frame label in the corner)."""
import os
import sys
from PIL import Image, ImageDraw
out, files = sys.argv[1], sys.argv[2:]
ims = [Image.open(f).convert("RGB") for f in files]
w, h = 270, 480; n = len(ims); cols = min(n, 5); rows = (n + cols - 1) // cols
s = Image.new("RGB", (w * cols, h * rows), "white"); d = ImageDraw.Draw(s)
for i, (im, f) in enumerate(zip(ims, files)):
    x, y = (i % cols) * w, (i // cols) * h
    s.paste(im.resize((w, h)), (x, y)); d.rectangle([x, y, x + 54, y + 18], fill="black"); d.text((x + 4, y + 3), os.path.basename(f).split(".")[0], fill="white")
s.save(out)
