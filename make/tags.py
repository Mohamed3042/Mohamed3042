"""One quiet row of dark drops with the names of the tools, and the place where the black runs out at the end of the page.

    python make/tags.py --out pictures
"""
import argparse
import numpy as np
from PIL import Image, ImageDraw
from days import Skin, SS, font, smax, step

TAGS = ["Python", "TypeScript", "C#", "React", "Electron", "Three.js", "FastAPI", "Playwright", "Remotion"]


class Row(Skin):
    def __init__(self, W, H, lines, size, tall, pad, gap):
        self.W, self.H, self.p, self.words = W * SS, H * SS, 30 * SS, None
        self.Y, self.X = np.mgrid[0:self.H, 0:self.W].astype(np.float32)
        self.f, self.caps = font(size, 620), []
        d = ImageDraw.Draw(Image.new("L", (8, 8)))
        for n, line in enumerate(lines):
            wide = [d.textlength(t, font=self.f) + 2 * pad for t in line]
            x = (W - sum(wide) - gap * (len(line) - 1)) / 2
            y = H / 2 + (n - (len(lines) - 1) / 2) * tall * 1.42
            for t, w in zip(line, wide):
                self.caps.append((t, x + w / 2, y, w / 2, tall / 2, n)); x += w + gap

    def height(self, _=0):
        z, rng = np.zeros((self.H, self.W), np.float32), np.random.default_rng(4)
        last = None
        for t, cx, cy, hw, hh, n in self.caps:
            r = hh * SS
            sag = r * .10 * np.cos((self.X - cx * SS) / (hw * SS) * 1.6)             # it hangs a little
            dx = np.maximum(np.abs(self.X - cx * SS) - (hw * SS - r), 0)
            d = np.hypot(dx, (self.Y - cy * SS - sag) * np.where(self.Y > cy * SS, .94, 1.04)) / (r * 1.08)
            z = np.maximum(z, r * .62 * np.clip(1 - d * d, 0, 1) ** .95)
            if last and last[1] == n:                                                 # a thread from drop to drop
                x0, x1 = last[0] * SS, (cx - hw) * SS
                u = (self.X - x0) / max(x1 - x0, 1)
                th = r * (.05 + .22 * np.abs(np.clip(u, 0, 1) * 2 - 1) ** 2.5)
                q = np.abs(self.Y - cy * SS - r * .16) / th
                z = smax(z, np.where((u > -.5) & (u < 1.5), th * .8 * np.clip(1 - q * q, 0, 1) ** .9, 0), r * .10)
            last = (cx + hw, n)
        return z

    def picture(self, i=0):
        im = super().picture(i)
        d = ImageDraw.Draw(im)
        for t, cx, cy, hw, hh, n in self.caps:
            d.text((cx, cy + hh * .10), t, font=self.f, fill=(222, 236, 247), anchor="mm")
        return im


class End(Skin):
    """the last picture: the panel ends in liquid that runs down over the page, whatever colour the page has"""
    def __init__(self, W, H, seed, n):
        self.W, self.H, self.p, self.words = W * SS, H * SS, 30 * SS, None
        self.Y, self.X = np.mgrid[0:self.H, 0:self.W].astype(np.float32)
        rng, s = np.random.default_rng(seed), SS * W / 1692 * (1.0 if W > 1000 else 1.5)
        edge = self.H * .20 + 9 * s * np.sin(self.X / (97 * s)) + 6 * s * np.sin(self.X / (41 * s) + 2)
        f = self.Y - edge                                                             # below zero: liquid
        for i in range(n):
            x = self.W * (i + .15 + .7 * rng.random()) / n
            L, w = self.H * (.10 + .56 * rng.random() ** 2.1), s * (7 + 9 * rng.random())
            y1 = self.H * .20 + L
            u = np.clip((self.Y - self.H * .1) / (y1 - self.H * .1), 0, 1)
            wide = w * (.55 + 1.5 * (1 - u) ** 5 + .75 * step(.72, 1, u))             # thin neck, heavy end
            d = np.hypot(self.X - x, np.maximum(self.Y - y1, 0)) - wide
            f = -smax(-f, -d, 34 * s)
        self.f, self.r = f, 15 * s
        self.alpha = Image.fromarray((np.clip(.5 - f, 0, 1) * 255).astype(np.uint8)).resize((W, H), Image.LANCZOS)

    def height(self, _=0):
        e = np.clip(self.f + self.r, 0, self.r)
        return np.sqrt(np.maximum(self.r ** 2 - e ** 2, 0)) * .9

    def picture(self, i=0):
        z = self.height()
        rgb = self.light(z)
        h, w = self.H // SS, self.W // SS
        rgb = rgb.reshape(h, SS, w, SS, 3).mean((1, 3)) * 1.35
        rgb = np.clip((rgb * (2.51 * rgb + .03)) / (rgb * (2.43 * rgb + .59) + .14), 0, 1) ** (1 / 2.2)
        rgb = np.clip(rgb - .10, 0, 1) / .90
        im = Image.fromarray((rgb * 255 + .5).astype(np.uint8))
        im.putalpha(self.alpha)
        return im


if __name__ == "__main__":
    a = argparse.ArgumentParser(); a.add_argument("--out", default="pictures"); o = a.parse_args()
    Row(1692, 170, [TAGS], 43, 84, 29, 17).picture().save(f"{o.out}/tools.webp", quality=88, method=6)
    Row(924, 400, [TAGS[:3], TAGS[3:6], TAGS[6:]], 58, 92, 46, 26).picture().save(f"{o.out}/tools-phone.webp", quality=88, method=6)
    End(1692, 260, 23, 11).picture().save(f"{o.out}/end.webp", quality=88, method=6)
    End(924, 260, 8, 6).picture().save(f"{o.out}/end-phone.webp", quality=88, method=6)
