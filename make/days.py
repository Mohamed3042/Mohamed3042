"""The year as drops under a black skin. Something swims underneath, swallows the days and sets them free.

    python make/days.py --login <name> --out pictures            asks GitHub (needs GITHUB_TOKEN)
    python make/days.py --from calendar.json --out pictures      uses a saved answer

Needs numpy and pillow. No graphics card. The size of a drop is the real number of contributions of that day.
"""
import argparse, json, math, os, urllib.request
import numpy as np
from PIL import Image, ImageDraw, ImageFont

LOOP, FPS, SS = 8.0, 15, 2                     # seconds, pictures per second, supersampling
ASK = """query($l:String!){user(login:$l){contributionsCollection{contributionCalendar{totalContributions
weeks{contributionDays{date weekday contributionCount}}}}}}"""


def ask(login, token):
    req = urllib.request.Request("https://api.github.com/graphql",
        json.dumps({"query": ASK, "variables": {"l": login}}).encode(),
        {"Authorization": "bearer " + token, "User-Agent": "days"})
    return json.load(urllib.request.urlopen(req, timeout=60))


def days(answer):
    cal = answer["data"]["user"]["contributionsCollection"]["contributionCalendar"]
    out = []
    for w, week in enumerate(cal["weeks"]):
        for d in week["contributionDays"]:
            wd = d.get("weekday")
            if wd is None:
                y, m, dd = map(int, d["date"].split("-"))
                wd = (__import__("datetime").date(y, m, dd).weekday() + 1) % 7
            out.append((w, wd, d["contributionCount"]))
    return out, len(cal["weeks"]), cal["totalContributions"]


def font(size, weight=500):
    f = ImageFont.truetype(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts", "SofiaSansExtraCondensed.ttf"), size)
    f.set_variation_by_axes([weight])
    return f


def smax(a, b, k):
    h = np.clip(k - np.abs(a - b), 0, None) / k
    return np.maximum(a, b) + h * h * k * .25


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


class Skin:
    def __init__(self, cal, W, H, pitch, rows, words=None):
        """rows: how many strips the year is folded into"""
        self.W, self.H, self.rows, self.words = W * SS, H * SS, rows, words
        p = self.p = pitch * SS
        self.weeks = math.ceil(cal[1] / rows)
        self.left = (self.W - (self.weeks - 1) * p) / 2
        self.strip = self.H / rows
        big = sorted(c for _, _, c in cal[0] if c)
        big = big[int(len(big) * .92)] if big else 1
        self.drops = []
        for w, wd, c in cal[0]:
            r, col = divmod(w, self.weeks)
            x = self.left + col * p
            y = self.strip * r + self.strip / 2 + (wd - 3) * p + self.lift(r)
            size = 0 if not c else p * (.24 + .30 * min(1, c / big) ** .55)
            self.drops.append([x, y, size, r])
        self.drops = np.array(self.drops)
        self.Y, self.X = np.mgrid[0:self.H, 0:self.W].astype(np.float32)
        self.R = 1.62 * p                        # half the thickness of the swimmer
        self.L = 20 * p                          # its length
        self.frames = int(LOOP * FPS)
        self.way = rows * self.W + self.L + 6 * p
        self.alive = self.breathe()

    def lift(self, row):                         # the two halves of the year move a little together, the words get room
        return self.p * ((.25 - 1.05 * row) if self.rows > 1 else -.35)

    def head(self, t):                           # it rests a moment out of sight, then swims through
        u = (t / LOOP) % 1
        return -2 * self.p + self.way * step(.03, .97, u) * .35 + self.way * np.clip((u - .03) / .94, 0, 1) * .65

    def spine(self, s):                          # where the swimmer's way lies at the distance s
        row = np.clip(np.floor(s / self.W), 0, self.rows - 1)
        x = s - row * self.W
        y = self.strip * (row + .5) + self.lift(row) + self.p * (1.55 * np.sin(s / (4.6 * self.p)) + .55 * np.sin(s / (2.3 * self.p) + 1))
        return x, y, row

    def body(self, t, n=90):
        h = self.head(t)
        u = np.linspace(0, 1, n)
        s = h - u * self.L
        x, y, row = self.spine(s)
        r = self.R * np.sqrt(np.clip(1 - ((u - .16) / np.where(u < .16, .16, .84)) ** 2, 0, 1)) * (1 - .35 * u)
        return x, y, r, row, s

    def breathe(self):
        """how much of every drop is there, picture by picture: swallowed, then back with a small overshoot"""
        n, d = self.frames, self.drops
        a, v, sub = np.ones(len(d)), np.zeros(len(d)), 6
        out = np.ones((n, len(d)))
        for i in range(-n, n):                   # one loop to settle, one to keep: so the end meets the beginning
            x, y, r, row, _ = self.body(((i % n) + .5) / FPS)
            q = np.min(np.hypot(d[:, None, 0] - x, d[:, None, 1] - y) - r + (row != d[:, None, 3]) * 1e6, 1)
            goal = step(-.35 * self.p, .55 * self.p, q)
            for _ in range(sub):
                k = np.where(goal < a, 260, 60)
                v += (k * (goal - a) - np.where(goal < a, 30, 6.5) * v) / FPS / sub
                a += v / FPS / sub
            if i >= 0:
                out[i] = a
        return np.clip(out, 0, 1.4)

    def height(self, i):
        t, p = i / FPS, self.p
        w = 2 * math.pi * t / LOOP
        X, Y = self.X, self.Y
        z = .055 * p * (np.sin(X / (3.7 * p) + 2 * w) * np.sin(Y / (2.1 * p) - w) + .6 * np.sin(X / (1.9 * p) - Y / (2.7 * p) + 3 * w))
        # the swimmer, worked out on a small picture: it is smooth
        q = 4
        b = np.zeros((self.H // q + 1, self.W // q + 1), np.float32)
        yy, xx = np.mgrid[0:b.shape[0], 0:b.shape[1]].astype(np.float32) * q
        for strand in range(3):                  # one thick body, two thin ones that wind around it
            x, y, r, row, s = self.body(t, 260)
            if strand:
                u = (s[0] - s) / self.L
                side = math.pi * (strand - 1) + s / (1.9 * p)
                y = y + np.sin(side) * r * 1.25 * step(0, .2, u)
                r = r * .30 + .10 * p * (r > 1)
            ok = (x > -3 * self.R) & (x < self.W + 3 * self.R) & (r > 1)
            g = np.zeros_like(b)
            for cx, cy, cr in zip(x[ok], y[ok], r[ok]):
                x0, x1 = int(max(0, (cx - 2.1 * cr) // q)), int(max(0, (cx + 2.1 * cr) // q + 1))
                if x1 > x0:
                    d2 = ((xx[:, x0:x1] - cx) ** 2 + (yy[:, x0:x1] - cy) ** 2) / (cr * cr * 3.6)
                    g[:, x0:x1] = np.maximum(g[:, x0:x1], cr * (.62 if not strand else .9) * np.clip(1 - d2, 0, 1) ** 1.8)
            b = smax(b, g, .45 * p) if strand else g
        for _ in range(2):                       # a soft skin over it all
            for ax in (0, 1):
                b = (np.roll(b, 2, ax) + np.roll(b, -2, ax) + 4 * (np.roll(b, 1, ax) + np.roll(b, -1, ax)) + 6 * b) / 16
        b = np.asarray(Image.fromarray(b).resize((b.shape[1] * q, b.shape[0] * q), Image.BICUBIC))[:self.H, :self.W]
        b = np.clip(b, 0, None)
        # the days
        dz = np.zeros_like(z)
        for (cx, cy, size, rr), a in zip(self.drops, self.alive[i]):
            size = size or .11 * p               # a day without anything: a pinhead
            m, amp = size * (.55 + .45 * a), size * .66 * a
            if amp < .01:
                continue
            m2 = m * 1.12
            x0, x1, y0, y1 = int(max(0, cx - m2)), int(min(self.W, cx + m2 + 2)), int(max(0, cy - m2)), int(min(self.H, cy + m2 + 2))
            d2 = ((X[y0:y1, x0:x1] - cx) ** 2 + (Y[y0:y1, x0:x1] - cy) ** 2) / (m2 * m2)
            dome = amp * np.clip(1 - d2, 0, 1) ** 1.25
            c = dz[y0:y1, x0:x1]
            dz[y0:y1, x0:x1] = np.maximum(c, dome)
        return z + np.sqrt(b * b + dz * dz)

    def light(self, z):
        gy, gx = np.gradient(z)
        gx, gy = -gx, -gy
        g2 = gx * gx + gy * gy
        nz = 1 / np.sqrt(1 + g2)
        k = 2 / np.maximum(1 - g2, .02)          # where the mirrored look goes, per unit of height
        lx, ly = gx * k, gy * k
        u = (self.X / self.W - .5) * 1.2
        fres = .055 + .945 * (1 - np.clip(nz, 0, 1)) ** 4
        lap = np.abs(np.gradient(gx, axis=1) + np.gradient(gy, axis=0))
        wide = np.clip(4.5 * lap, 0, .34)        # a small drop sees a wide lamp, the long back a thin line

        def glow(d, w):
            return np.exp(-(d / w) ** 2)

        def rod(d, half, w):
            return np.exp(-(np.maximum(np.abs(d) - half, 0) / w) ** 2)
        c = 15 * glow(ly + 1.0, .045 + wide) * rod(lx + u, 2.4, .6)            # the thin cold lamp above
        c += np.clip(2.5 * glow(ly + 1.5, 1.05) * rod(lx + u, 2.2, 1.2) - .23, 0, None)   # a wide dim sky around it: this shows the body
        c += 4.0 * glow(lx + u + 2.1, .06 + wide * .7) * rod(ly, .9, .5)       # one lamp at each side
        c += 4.0 * glow(lx + u - 2.3, .06 + wide * .7) * rod(ly, .9, .5)
        c += 3.0 * glow(ly - 2.0, .10 + wide) * rod(lx + u, 1.6, .8)           # and a weak one below
        c = c * step(.99, .80, g2)
        cold = np.array([.70, .88, 1.0], np.float32)
        rgb = (c * fres)[..., None] * cold + (np.clip(fres - .055, 0, 1) * .16)[..., None] * np.array([.30, .56, .85], np.float32)
        return rgb

    def picture(self, i):
        rgb = self.light(self.height(i)).astype(np.float32)
        h, w = self.H // SS, self.W // SS
        rgb = rgb[:h * SS, :w * SS].reshape(h, SS, w, SS, 3).mean((1, 3)) * 1.35
        rgb = (rgb * (2.51 * rgb + .03)) / (rgb * (2.43 * rgb + .59) + .14)
        rgb = np.clip(rgb, 0, 1) ** (1 / 2.2)
        rgb = np.clip(rgb - .03, 0, 1) / .97
        # the panel ends in black on every side
        yy = np.minimum(np.arange(h), np.arange(h)[::-1])[:, None, None]
        xx = np.minimum(np.arange(w), np.arange(w)[::-1])[None, :, None]
        rgb *= step(0, 60, yy) * step(0, 70, xx)
        im = Image.fromarray((rgb * 255 + .5).astype(np.uint8))
        if self.words:
            ImageDraw.Draw(im).text((w / 2, h - self.words[1] * 1.15), self.words[0], font=font(self.words[1]), fill=(126, 146, 162), anchor="mm")
        return im


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--login"); a.add_argument("--from", dest="src"); a.add_argument("--out", default="pictures")
    a.add_argument("--only", type=int, default=-1, help="one single picture as PNG, to look at"); a.add_argument("--quality", type=int, default=62)
    o = a.parse_args()
    ans = json.load(open(o.src, encoding="utf8")) if o.src else ask(o.login, os.environ["GITHUB_TOKEN"])
    cal = days(ans)
    os.makedirs(o.out, exist_ok=True)
    for name, W, H, pitch, rows in (("days", 1692, 340, 30.6, 1), ("days-phone", 924, 650, 32.5, 2)):
        s = Skin(cal, W, H, pitch, rows, ("Every drop is one day of my year", 30 if rows == 1 else 42))
        if o.only >= 0:
            s.picture(o.only).save(f"{o.out}/{name}-{o.only}.png"); continue
        first = s.picture(0)
        s.picture(round(s.frames * .47)).save(f"{o.out}/{name}-still.webp", quality=82, method=6)   # for readers without motion
        first.save(f"{o.out}/{name}.webp", save_all=True, append_images=(s.picture(i) for i in range(1, s.frames)),
                   duration=round(1000 / FPS), loop=0, quality=o.quality, method=4, minimize_size=False)
        print(name, os.path.getsize(f"{o.out}/{name}.webp") // 1024, "KB")
    print(cal[2], "contributions")


if __name__ == "__main__":
    main()
