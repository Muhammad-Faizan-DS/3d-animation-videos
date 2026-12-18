import sys
from PIL import Image
out, files = sys.argv[1], sys.argv[2:]
ims = [Image.open(f).convert("RGB") for f in files]
w, h = 270, 480; n = len(ims); cols = min(n, 5); rows = (n + cols - 1) // cols
s = Image.new("RGB", (w * cols, h * rows), "white")
for i, im in enumerate(ims): s.paste(im.resize((w, h)), ((i % cols) * w, (i // cols) * h))
s.save(out)
