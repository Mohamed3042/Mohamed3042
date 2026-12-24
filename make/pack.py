"""Frames to one animated WebP. Where hardly anything moves, two frames become one that stays twice as long.

    python make/pack.py <frames folder> <out.webp> --fps 20 --quality 55 [--width 1692] [--still out-still.webp]
"""
import argparse, glob, os
import numpy as np
from PIL import Image

a = argparse.ArgumentParser()
a.add_argument("folder"); a.add_argument("out"); a.add_argument("--fps", type=float, default=20)
a.add_argument("--quality", type=int, default=55); a.add_argument("--width", type=int); a.add_argument("--still")
a.add_argument("--calm", type=float, default=0, help="below this mean difference two frames become one")
o = a.parse_args()


def load(f):
    im = Image.open(f).convert("RGB")
    if o.width and o.width != im.width:
        im = im.resize((o.width, round(im.height * o.width / im.width / 2) * 2), Image.LANCZOS)
    return im


files = sorted(glob.glob(os.path.join(o.folder, "f*.webp")) + glob.glob(os.path.join(o.folder, "f*.png")))
small = [np.asarray(Image.open(f).convert("L").resize((420, 180), Image.BILINEAR), np.float32) for f in files]
move = [float(np.abs(small[i] - small[(i + 1) % len(small)]).mean()) for i in range(len(small))]
print("seam %.3f, beside it %.3f and %.3f, most %.3f" % (move[-1], move[-2], move[0], max(move)))
keep, wait, i, ms = [], [], 0, 1000 / o.fps
while i < len(files):
    n = 2 if i + 1 < len(files) and max(move[i], move[i + 1]) < o.calm else 1
    keep.append(files[i]); wait.append(round(ms * n)); i += n
first = load(keep[0])
if o.still:
    first.save(o.still, quality=86, method=6)
first.save(o.out, save_all=True, append_images=(load(f) for f in keep[1:]), duration=wait, loop=0, quality=o.quality, method=6)
print(o.out, len(keep), "of", len(files), "frames,", sum(wait) / 1000, "s,", round(os.path.getsize(o.out) / 1e6, 2), "MB,", first.size)
